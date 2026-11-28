import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { cpcbProvider } from '@/lib/services/providers/CpcbDataGovInProvider';
import { envCache } from '@/lib/services/cache/EnvironmentalDataCache';
import type { CpcbStationObservation } from '@/lib/types-cpcb';

export const INDIA_CITY_TARGETS = [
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
});

export async function GET(request: NextRequest) {
  const searchParams = new URL(request.url).searchParams;
  const parsed = QuerySchema.safeParse({
    cities: searchParams.get('cities') || undefined,
  });
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid city query' }, { status: 400 });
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

  let groupedResults: Array<{ city: string; state: string; stations: CpcbStationObservation[] }> = [];
  try {
    const cached = await envCache.getOrFetch(
      `provider:data-gov-in:cpcb:cities:${targets.map((target) => target.city).join(',')}`,
      () => cpcbProvider.fetchStationsByCities(targets),
      30 * 60,
      2 * 60 * 60
    );
    groupedResults = cached.data;
  } catch (error) {
    groupedResults = targets.map((target) => ({
      city: target.city,
      state: target.state,
      stations: [],
    }));
  }

  const results = groupedResults.map((result) => {
    const validStations = result.stations;
    const representative = validStations[0] ?? null;
    return {
      city: result.city,
      state: result.state,
      available: representative !== null,
      representativeStation: representative,
      stationCount: validStations.length,
      allStations: validStations,
      ...(representative ? {} : {
        unavailableReason:
          'CPCB provider did not return a validated station observation for this city',
      }),
    };
  });

  return NextResponse.json({
    data: results,
    meta: {
      provider: 'data.gov.in/CPCB',
      measurementType: 'cpcb_methodology_calculated',
      targetCount: targets.length,
      availableCount: results.filter((result) => result.available).length,
      representativeRule:
        'City rows use the available station with the highest calculated AQI for comparison; they do not represent a city-wide average.',
    },
  });
}
