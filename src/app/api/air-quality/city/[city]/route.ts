/**
 * GET /api/air-quality/city/[city]?state=Odisha
 *
 * Returns all CPCB monitoring stations for a named city.
 * Optional state parameter narrows results when multiple states share a city name.
 * Returns all stations in that city, unsorted.
 */

import { NextRequest } from 'next/server';
import { CityQuerySchema } from '@/lib/schemas-cpcb';
import { cpcbProvider } from '@/lib/services/providers/CpcbDataGovInProvider';
import { handleCpcbRouteError } from '@/lib/server/cpcbRouteError';
import { envCache } from '@/lib/services/cache/EnvironmentalDataCache';
import { secureJson } from '@/lib/server/security';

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
    return secureJson(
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

    return secureJson({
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
    return handleCpcbRouteError(err, 'Failed to retrieve city CPCB stations');
  }
}
