import { NextRequest, NextResponse } from 'next/server';
import { LocationSearchQuerySchema } from '@/lib/schemas';
import { PRESET_URBAN_LOCATIONS, searchLocations } from '@/lib/services/geocodingService';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query) {
      return NextResponse.json({
        results: PRESET_URBAN_LOCATIONS,
      });
    }

    const parseResult = LocationSearchQuerySchema.safeParse({ query });
    if (!parseResult.success) {
      return NextResponse.json(
        { error: 'Invalid search query', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const results = await searchLocations(parseResult.data.query);
    return NextResponse.json({ results });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : 'Location search error';
    return NextResponse.json(
      { error: 'Failed to search locations', message: msg },
      { status: 500 }
    );
  }
}

