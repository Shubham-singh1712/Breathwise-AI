import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { fetchAirQualityByCoords } from '@/lib/services/airQualityService';
import { DEMO_CITIES } from '@/lib/mock-data';

const QuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  city: z.string().optional(),
  demoKey: z.string().optional(),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parseResult = QuerySchema.safeParse({
      lat: searchParams.get('lat') || undefined,
      lng: searchParams.get('lng') || undefined,
      city: searchParams.get('city') || undefined,
      demoKey: searchParams.get('demoKey') || undefined,
    });

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const { lat, lng, city, demoKey } = parseResult.data;

    // Check if a specific demonstration dataset was requested
    if (demoKey && DEMO_CITIES[demoKey]) {
      return NextResponse.json({
        data: DEMO_CITIES[demoKey],
        notice: 'Demonstration dataset loaded for simulation and planning.',
      });
    }

    // Default to Delhi coordinates if none specified
    const targetLat = lat ?? 28.6139;
    const targetLng = lng ?? 77.2090;
    const targetCity = city || (lat ? 'Selected Coordinates' : 'Delhi NCR');

    const airQualityData = await fetchAirQualityByCoords(targetLat, targetLng, targetCity);

    return NextResponse.json({
      data: airQualityData,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown server error';
    return NextResponse.json(
      { error: 'Failed to retrieve air quality telemetry', message: errorMessage },
      { status: 500 }
    );
  }
}
