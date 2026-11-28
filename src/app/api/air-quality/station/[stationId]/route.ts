/**
 * GET /api/air-quality/station/[stationId]
 *
 * Returns a single CPCB monitoring station by its slugified station ID.
 * Station IDs are derived by slugifying the station name from data.gov.in.
 * Example: "lingraj-mandir-bhubaneswar-ospcb"
 *
 * Returns 404 if no matching station is found.
 */

import { NextRequest, NextResponse } from 'next/server';
import { StationIdSchema } from '@/lib/schemas-cpcb';
import { cpcbProvider, ProviderUnavailableError, ProviderAuthError } from '@/lib/services/providers/CpcbDataGovInProvider';
import { envCache } from '@/lib/services/cache/EnvironmentalDataCache';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ stationId: string }> }
) {
  const { stationId: rawStationId } = await params;

  const parseResult = StationIdSchema.safeParse({
    stationId: decodeURIComponent(rawStationId ?? ''),
  });

  if (!parseResult.success) {
    return NextResponse.json(
      { error: 'Invalid station ID', details: parseResult.error.format() },
      { status: 400 }
    );
  }

  const { stationId } = parseResult.data;
  const cacheKey = `cpcb:station:${stationId}`;

  try {
    const result = await envCache.getOrFetch(
      cacheKey,
      () => cpcbProvider.fetchStationById(stationId),
      30 * 60,
      2 * 60 * 60
    );

    if (result.data === null) {
      return NextResponse.json(
        {
          error: 'Station not found',
          stationId,
          message: 'No CPCB monitoring station with this ID was found in the data.gov.in dataset.',
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      data: result.data,
      meta: {
        source: 'data.gov.in/CPCB',
        measurementType: 'cpcb_methodology_calculated',
        cacheStatus: result.fromCache ? (result.isStale ? 'stale_fallback' : 'cached') : 'fresh',
        disclaimer:
          'AQI is calculated from pollutant measurements using CPCB National AQI Methodology. ' +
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
    if (err instanceof ProviderUnavailableError) {
      return NextResponse.json(
        { error: 'CPCB data temporarily unavailable', reason: err.message },
        { status: 503 }
      );
    }
    const message = err instanceof Error ? err.message : String(err);
    return NextResponse.json(
      { error: 'Failed to retrieve station data', message },
      { status: 500 }
    );
  }
}
