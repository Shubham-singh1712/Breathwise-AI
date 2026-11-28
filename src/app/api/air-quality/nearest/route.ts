/**
 * GET /api/air-quality/nearest?lat=20.2961&lng=85.8245&radius=100
 *
 * Returns the nearest CPCB monitoring stations to the provided coordinates.
 * Returns up to 5 stations sorted by distance ascending.
 * India-only scope: lat 6°N–38°N, lng 68°E–98°E.
 */

import { NextRequest, NextResponse } from 'next/server';
import { NearestQuerySchema } from '@/lib/schemas-cpcb';
import { cpcbProvider, ProviderUnavailableError, ProviderAuthError, stationMatchesLocation } from '@/lib/services/providers/CpcbDataGovInProvider';
import { envCache } from '@/lib/services/cache/EnvironmentalDataCache';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const parseResult = NearestQuerySchema.safeParse({
    lat: searchParams.get('lat') ?? '',
    lng: searchParams.get('lng') ?? '',
    radius: searchParams.get('radius') ?? undefined,
    city: searchParams.get('city') ?? undefined,
    state: searchParams.get('state') ?? undefined,
  });

  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: parseResult.error.format() },
      { status: 400 }
    );
  }

  const { lat, lng, radius, city, state } = parseResult.data;
  // Round coordinates to 2 decimal places for cache key stability
  const latKey = Math.round(lat * 100) / 100;
  const lngKey = Math.round(lng * 100) / 100;
  const locationKey = `${city?.toLowerCase() ?? 'unknown'}:${state?.toLowerCase() ?? 'unknown'}`;
  const cacheKey = `provider:data-gov-in:cpcb:nearest:${locationKey}:${latKey}:${lngKey}:${radius}`;

  try {
    const result = await envCache.getOrFetch(
      cacheKey,
      () => cpcbProvider.fetchNearestStations(lat, lng, radius),
      30 * 60,
      2 * 60 * 60
    );

    const normalizedCity = city?.toLowerCase().replace(/\bncr\b/g, '').trim();
    const sameCity = normalizedCity
      ? result.data.filter((station) =>
          stationMatchesLocation(station.city, station.state, city!, state)
        )
      : result.data;
    const alternatives = normalizedCity
      ? result.data.filter((station) => !sameCity.some((match) => match.stationId === station.stationId))
      : [];

    return NextResponse.json({
      data: sameCity,
      alternatives: alternatives.map((station) => {
        const distanceKm = cpcbProvider.distanceBetween(lat, lng, station.latitude, station.longitude);
        return { ...station, distanceKm: Math.round(distanceKm * 10) / 10 };
      }),
      meta: {
        count: sameCity.length,
        alternativeCount: alternatives.length,
        queryCoordinates: { lat, lng },
        radiusKm: radius,
        source: 'data.gov.in/CPCB',
        measurementType: 'cpcb_methodology_calculated',
        cacheStatus: result.fromCache ? (result.isStale ? 'stale_fallback' : 'cached') : 'fresh',
        disclaimer:
          'AQI values are calculated from pollutant measurements using CPCB National AQI Methodology. ' +
          'India-only scope. Sorted by distance from query coordinates.',
      },
    });
  } catch (err) {
    if (err instanceof ProviderAuthError) {
      return NextResponse.json(
        { error: 'CPCB data unavailable', reason: 'API authentication failed.' },
        { status: 503 }
      );
    }
    if (err instanceof ProviderUnavailableError) {
      return NextResponse.json(
        { error: 'CPCB data temporarily unavailable', reason: err.message },
        { status: 503 }
      );
    }
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: 'Failed to retrieve nearest CPCB stations', message },
      { status: 500 }
    );
  }
}
