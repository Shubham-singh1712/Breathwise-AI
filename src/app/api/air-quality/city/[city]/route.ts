/**
 * GET /api/air-quality/city/[city]?state=Odisha
 *
 * Returns all CPCB monitoring stations for a named city.
 * Optional state parameter narrows results when multiple states share a city name.
 * Returns all stations in that city, unsorted.
 */

import { NextRequest, NextResponse } from 'next/server';
import { CityQuerySchema } from '@/lib/schemas-cpcb';
import { cpcbProvider, ProviderUnavailableError, ProviderAuthError, ProviderRateLimitError } from '@/lib/services/providers/CpcbDataGovInProvider';
import { envCache } from '@/lib/services/cache/EnvironmentalDataCache';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ city: string }> }
) {
  const { city: rawCity } = await params;
  const { searchParams } = new URL(request.url);

  const parseResult = CityQuerySchema.safeParse({
    city: decodeURIComponent(rawCity ?? ''),
    state: searchParams.get('state') ?? undefined,
  });

  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid city parameter', details: parseResult.error.format() },
      { status: 400 }
    );
  }

  const { city, state } = parseResult.data;
  const cacheKey = `cpcb:city:${city.toLowerCase()}:${(state ?? '').toLowerCase()}`;

  try {
    const result = await envCache.getOrFetch(
      cacheKey,
      () =>
        state
          ? cpcbProvider.fetchStationsByCity(state, city)
          : cpcbProvider.fetchStationsByCity_AnyState(city),
      30 * 60,
      2 * 60 * 60
    );

    return NextResponse.json({
      data: result.data,
      meta: {
        count: result.data.length,
        city,
        state: state ?? null,
        source: 'data.gov.in/CPCB',
        measurementType: 'cpcb_methodology_calculated',
        cacheStatus: result.fromCache ? (result.isStale ? 'stale_fallback' : 'cached') : 'fresh',
        disclaimer:
          'AQI values are calculated from pollutant measurements using CPCB National AQI Methodology. ' +
          'Not a published official CPCB AQI value.',
      },
    });
  } catch (err) {
    if (err instanceof ProviderAuthError) {
      return NextResponse.json(
        { error: 'CPCB data unavailable', reason: 'API authentication failed.' },
        { status: 503 }
      );
    }
    if (err instanceof ProviderRateLimitError) {
      return NextResponse.json(
        { error: 'CPCB data temporarily rate-limited', reason: err.message },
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
      { error: 'Failed to retrieve city CPCB stations', message },
      { status: 500 }
    );
  }
}
