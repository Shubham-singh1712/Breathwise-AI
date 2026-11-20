import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { airQualityService } from '@/lib/services/airQualityService';
import { DEMO_CITIES } from '@/lib/mock-data';
import { AQIScaleId, classifyByScale } from '@/lib/aqi-classification';

const QuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  city: z.string().optional(),
  demoKey: z.string().optional(),
  scale: z.enum(['in_cpcb', 'us_epa', 'eu_eaqi']).optional().default('in_cpcb'),
  refresh: z.coerce.boolean().optional().default(false),
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const parseResult = QuerySchema.safeParse({
      lat: searchParams.get('lat') || undefined,
      lng: searchParams.get('lng') || undefined,
      city: searchParams.get('city') || undefined,
      demoKey: searchParams.get('demoKey') || undefined,
      scale: searchParams.get('scale') || undefined,
      refresh: searchParams.get('refresh') || undefined,
    });

    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const { lat, lng, city, demoKey, scale, refresh } = parseResult.data;

    // Check if a specific demonstration dataset was requested
    if (demoKey && DEMO_CITIES[demoKey]) {
      const demoData = DEMO_CITIES[demoKey];
      const activeClassification =
        demoData.scales?.[scale as AQIScaleId] || classifyByScale(scale as AQIScaleId, demoData.aqi, demoData.dominantPollutant);

      return NextResponse.json({
        data: {
          ...demoData,
          activeScale: scale,
          aqi: activeClassification.value,
          severity: activeClassification.category,
        },
        notice: 'Demonstration dataset loaded for simulation and planning.',
      });
    }

    // Default coordinates: Delhi NCR (28.6139, 77.2090) if none provided
    const targetLat = lat ?? 28.6139;
    const targetLng = lng ?? 77.2090;
    const targetCity = city || (lat ? undefined : 'Delhi NCR');

    const airQualityData = await airQualityService.getEnvironmentalData(targetLat, targetLng, targetCity, {
      activeScale: scale as AQIScaleId,
      forceFresh: refresh,
    });

    return NextResponse.json({
      data: airQualityData,
    });
  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown server error';
    return NextResponse.json(
      { error: 'Failed to retrieve environmental telemetry', message: errorMessage },
      { status: 500 }
    );
  }
}
