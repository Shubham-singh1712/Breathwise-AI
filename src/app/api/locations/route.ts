import { NextRequest } from 'next/server';
import { LocationSearchQuerySchema } from '@/lib/schemas';
import { PRESET_URBAN_LOCATIONS, searchLocations } from '@/lib/services/geocodingService';
import { secureJson } from '@/lib/server/security';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const query = searchParams.get('q');

    if (!query) {
      return secureJson({
        results: PRESET_URBAN_LOCATIONS,
      });
    }

    const parseResult = LocationSearchQuerySchema.safeParse({ query });
    if (!parseResult.success) {
      return secureJson(
        { error: 'Invalid search query', details: parseResult.error.format() },
        { status: 400 }
      );
    }

    const results = await searchLocations(parseResult.data.query);
    return secureJson({ results });
  } catch {
    return secureJson(
      { error: 'Failed to search locations' },
      { status: 500 }
    );
  }
}

