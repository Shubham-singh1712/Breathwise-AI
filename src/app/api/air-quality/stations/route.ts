/**
 * GET /api/air-quality/stations?state=Odisha&city=Bhubaneswar
 *
 * Returns all CPCB monitoring stations for a city + state combination.
 * Data sourced from data.gov.in CPCB Real-Time AQI dataset.
 * AQI values are calculated using CPCB Methodology — not published CPCB values.
 */

import { NextRequest, NextResponse } from 'next/server';
import { StationsQuerySchema } from '@/lib/schemas-cpcb';
import { cpcbProvider, ProviderUnavailableError, ProviderAuthError } from '@/lib/services/providers/CpcbDataGovInProvider';
import { envCache } from '@/lib/services/cache/EnvironmentalDataCache';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const parseResult = StationsQuerySchema.safeParse({
    state: searchParams.get('state') ?? '',
    city: searchParams.get('city') ?? '',
  });

  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid query parameters', details: parseResult.error.format() },
      { status: 400 }
    );
  }

  const { state, city } = parseResult.data;
  const cacheKey = `cpcb:stations:${state.toLowerCase()}:${city.toLowerCase()}`;

  try {
    const result = await envCache.getOrFetch(
      cacheKey,
      () => cpcbProvider.fetchStationsByCity(state, city),
      30 * 60,   // 30 min fresh TTL
      2 * 60 * 60  // 2 hr SWR TTL
    );

    return NextResponse.json({
      data: result.data,
      meta: {
        count: result.data.length,
        state,
        city,
        source: 'data.gov.in/CPCB',
        measurementType: 'cpcb_methodology_calculated',
        cacheStatus: result.fromCache ? (result.isStale ? 'stale_fallback' : 'cached') : 'fresh',
        disclaimer:
          'AQI values are calculated from pollutant measurements using CPCB National AQI Methodology. ' +
          'This is not a published official CPCB AQI value. Data sourced from data.gov.in.',
      },
    });
  } catch (err) {
    if (err instanceof ProviderAuthError) {
      return NextResponse.json(
        { error: 'CPCB data unavailable', reason: 'API authentication failed. Check DATA_GOV_IN_API_KEY.' },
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
      { error: 'Failed to retrieve CPCB station data', message },
      { status: 500 }
    );
  }
}
