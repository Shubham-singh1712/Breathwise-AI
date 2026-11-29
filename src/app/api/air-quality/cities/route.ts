import { NextRequest } from 'next/server';
import { z } from 'zod';
import { cpcbProvider } from '@/lib/services/providers/CpcbDataGovInProvider';
import { envCache } from '@/lib/services/cache/EnvironmentalDataCache';
import { secureJson } from '@/lib/server/security';
import type { CpcbStationObservation } from '@/lib/types-cpcb';

const INDIA_CITY_TARGETS = [
  { city: 'Delhi', state: 'Delhi' },
  { city: 'Mumbai', state: 'Maharashtra' },
  { city: 'Bengaluru', state: 'Karnataka' },
  { city: 'Kolkata', state: 'West Bengal' },
  { city: 'Chennai', state: 'Tamil Nadu' },
  { city: 'Hyderabad', state: 'Telangana' },
  { city: 'Pune', state: 'Maharashtra' },
  { city: 'Ahmedabad', state: 'Gujarat' },
  { city: 'Bhubaneswar', state: 'Odisha' },
  { city: 'Ludhiana', state: 'Punjab' },
  { city: 'Lucknow', state: 'Uttar Pradesh' },
  { city: 'Jaipur', state: 'Rajasthan' },
  { city: 'Patna', state: 'Bihar' },
  { city: 'Chandigarh', state: 'Chandigarh' },
] as const;

const QuerySchema = z.object({
  cities: z.string().max(1000).optional(),
  refresh: z.enum(['true', 'false']).optional(),
});

export async function GET(request: NextRequest) {
  const searchParams = new URL(request.url).searchParams;
  const parsed = QuerySchema.safeParse({
    cities: searchParams.get('cities') || undefined,
    refresh: searchParams.get('refresh') || undefined,
  });
  if (!parsed.success) {
    return secureJson({ error: 'Invalid city query' }, { status: 400 });
  }

  const requestedNames = parsed.data.cities
    ?.split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  const targets = requestedNames?.length
    ? INDIA_CITY_TARGETS.filter((target) =>
        requestedNames.some((name) => target.city.toLowerCase() === name.toLowerCase())
      )
    : [...INDIA_CITY_TARGETS];

  const cacheKey = `provider:data-gov-in:cpcb:cities:${targets.map((target) => target.city).join(',')}`;
  if (parsed.data.refresh === 'true') {
    envCache.invalidate(cacheKey);
  }

  let groupedResults: Array<{
    city: string;
    state: string;
    stations: CpcbStationObservation[];
    discoveredCount?: number;
    unavailableReason?: string;
    providerError?: boolean;
  }> = [];
  let cacheStatus: 'fresh' | 'cached' | 'stale_fallback' = 'fresh';
  let providerErrorMessage: string | null = null;

  try {
    const cached = await envCache.getOrFetch(
      cacheKey,
      () => cpcbProvider.fetchStationsByCities(targets),
      30 * 60,
      2 * 60 * 60
    );
    groupedResults = cached.data;
    cacheStatus = cached.fromCache ? (cached.isStale ? 'stale_fallback' : 'cached') : 'fresh';
    if (groupedResults.every((r) => r.stations.every((s) => s.aqiValue === null))) {
      envCache.invalidate(cacheKey);
    }
  } catch (error) {
    providerErrorMessage =
      error instanceof Error ? error.message : 'CPCB provider is currently unavailable.';
    console.error('[api/air-quality/cities] Provider failure:', providerErrorMessage);
    return secureJson(
      {
        error: providerErrorMessage,
        data: targets.map((target) => ({
          city: target.city,
          state: target.state,
          available: false,
          status: 'provider_unavailable',
          representativeStation: null,
          stationCount: 0,
          allStations: [],
          unavailableReason: providerErrorMessage,
        })),
        meta: {
          provider: 'data.gov.in/CPCB',
          providerStatus: 'unavailable',
          cacheStatus: 'none',
          targetCount: targets.length,
          availableCount: 0,
        },
      },
      { status: 503 }
    );
  }

  const results = groupedResults.map((result) => {
    const validStations = result.stations.filter((s) => s.aqiValue !== null);
    const representative = validStations[0] ?? result.stations[0] ?? null;
    const hasValidAqi = validStations.length > 0;
    const discovered = result.discoveredCount ?? result.stations.length;
    const status = hasValidAqi
      ? cacheStatus === 'stale_fallback'
        ? 'stale'
        : cacheStatus === 'cached'
          ? 'cached'
          : 'live_validated'
      : result.providerError
        ? 'provider_unavailable'
        : discovered > 0
          ? 'no_valid_observation'
          : 'no_station_discovered';

    return {
      city: result.city,
      state: result.state,
      available: hasValidAqi,
      status,
      representativeStation: representative,
      stationCount: result.stations.length,
      discoveredCount: discovered,
      allStations: result.stations,
      ...(hasValidAqi
        ? {}
        : {
            unavailableReason:
              result.unavailableReason ||
              'CPCB provider did not return a validated station observation for this city',
          }),
    };
  });

  const availableCount = results.filter((result) => result.available).length;
  const providerStatus =
    availableCount === targets.length
      ? 'live'
      : availableCount > 0
        ? 'partial'
        : 'degraded';

  return secureJson({
    data: results,
    meta: {
      provider: 'data.gov.in/CPCB',
      providerStatus,
      cacheStatus,
      measurementType: 'cpcb_methodology_calculated',
      targetCount: targets.length,
      availableCount,
      representativeRule:
        'City rows use the available station with the highest calculated AQI for comparison; they do not represent a city-wide average.',
    },
  });
}
