import { z } from 'zod';
import { envCache } from '../cache/EnvironmentalDataCache.ts';

export interface LocationInfo {
  id: string;
  name: string;
  city: string;
  state?: string;
  locality?: string;
  region?: string;
  country: string;
  countryCode?: string;
  lat: number;
  lng: number;
  isSmogHotspot?: boolean;
}

export const WINTER_SMOG_HOTSPOTS: LocationInfo[] = [
  { id: 'delhi-ncr', name: 'Delhi NCR', city: 'Delhi', state: 'Delhi', region: 'National Capital Territory', country: 'India', countryCode: 'IN', lat: 28.6139, lng: 77.2090, isSmogHotspot: true },
  { id: 'anand-vihar', name: 'Anand Vihar, Delhi', city: 'Delhi', state: 'Delhi', locality: 'Anand Vihar', region: 'Delhi', country: 'India', countryCode: 'IN', lat: 28.6469, lng: 77.3160, isSmogHotspot: true },
  { id: 'punjab-ludhiana', name: 'Ludhiana', city: 'Ludhiana', state: 'Punjab', region: 'Punjab', country: 'India', countryCode: 'IN', lat: 30.9010, lng: 75.8573, isSmogHotspot: true },
  { id: 'odisha-bhubaneswar', name: 'Bhubaneswar', city: 'Bhubaneswar', state: 'Odisha', region: 'Odisha', country: 'India', countryCode: 'IN', lat: 20.2961, lng: 85.8245, isSmogHotspot: true },
  { id: 'lahore-pk', name: 'Lahore', city: 'Lahore', state: 'Punjab', region: 'Punjab', country: 'Pakistan', countryCode: 'PK', lat: 31.5497, lng: 74.3436, isSmogHotspot: true },
  { id: 'beijing-cn', name: 'Beijing', city: 'Beijing', state: 'Beijing', region: 'Beijing', country: 'China', countryCode: 'CN', lat: 39.9042, lng: 116.4074, isSmogHotspot: true },
  { id: 'slc-ut', name: 'Salt Lake City', city: 'Salt Lake City', state: 'Utah', region: 'Utah', country: 'United States', countryCode: 'US', lat: 40.7608, lng: -111.8910, isSmogHotspot: true },
  { id: 'milan-it', name: 'Milan (Po Valley)', city: 'Milan', state: 'Lombardy', region: 'Lombardy', country: 'Italy', countryCode: 'IT', lat: 45.4642, lng: 9.1900, isSmogHotspot: true },
  { id: 'london-uk', name: 'London', city: 'London', state: 'Greater London', region: 'Greater London', country: 'United Kingdom', countryCode: 'GB', lat: 51.5074, lng: -0.1278 },
  { id: 'zurich-ch', name: 'Zurich (Baseline)', city: 'Zurich', state: 'Zurich', region: 'Zurich', country: 'Switzerland', countryCode: 'CH', lat: 47.3769, lng: 8.5417 },
  { id: 'kathmandu-np', name: 'Kathmandu', city: 'Kathmandu', state: 'Bagmati', region: 'Bagmati', country: 'Nepal', countryCode: 'NP', lat: 27.7172, lng: 85.3240, isSmogHotspot: true },
];

const OpenMeteoGeocodingSchema = z.object({
  results: z.array(z.object({
    id: z.number(),
    name: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    admin1: z.string().optional(),
    country: z.string().optional(),
    country_code: z.string().optional(),
  })).optional(),
});

export class LocationService {
  private static readonly GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
  private static readonly TIMEOUT_MS = 6000;

  /**
   * Search locations by query string (city, locality, or district).
   * Cached for 24 hours to minimize external requests.
   */
  public async searchLocations(query: string): Promise<LocationInfo[]> {
    const cleanQ = query.trim().toLowerCase();
    if (!cleanQ || cleanQ.length < 2) {
      return WINTER_SMOG_HOTSPOTS.slice(0, 6);
    }

    const cacheKey = `geo:search:${cleanQ}`;
    const cached = envCache.get<LocationInfo[]>(cacheKey, true);
    if (cached) {
      return cached.data;
    }

    try {
      const url = new URL(LocationService.GEOCODING_URL);
      url.searchParams.set('name', cleanQ);
      url.searchParams.set('count', '8');
      url.searchParams.set('language', 'en');
      url.searchParams.set('format', 'json');

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), LocationService.TIMEOUT_MS);

      const res = await fetch(url.toString(), {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timer);

      if (res.ok) {
        const json = await res.json();
        const parsed = OpenMeteoGeocodingSchema.safeParse(json);
        if (parsed.success && parsed.data.results && parsed.data.results.length > 0) {
          const results: LocationInfo[] = parsed.data.results.map((r) => ({
            id: `om-${r.id}`,
            name: r.name,
            city: r.name,
            state: r.admin1 || undefined,
            region: r.admin1 || '',
            country: r.country || '',
            countryCode: r.country_code || '',
            lat: Math.round(r.latitude * 10000) / 10000,
            lng: Math.round(r.longitude * 10000) / 10000,
          }));

          envCache.set(cacheKey, results, 86400, 172800); // 24hr fresh, 48hr SWR
          return results;
        }
      }
    } catch {
      // Graceful fallback to filtering local presets on network failure
    }

    // Filter local hotspots
    const matched = WINTER_SMOG_HOTSPOTS.filter(
      (loc) =>
        loc.name.toLowerCase().includes(cleanQ) ||
        loc.country.toLowerCase().includes(cleanQ) ||
        (loc.region && loc.region.toLowerCase().includes(cleanQ))
    );

    const fallbackResults = matched.length > 0 ? matched : WINTER_SMOG_HOTSPOTS.slice(0, 5);
    envCache.set(cacheKey, fallbackResults, 3600, 7200);
    return fallbackResults;
  }

  /**
   * Reverse-geocodes coordinate into readable city and country.
   */
  public async reverseGeocode(lat: number, lng: number): Promise<{ name: string; country: string }> {
    const key = `geo:rev:${lat.toFixed(2)}:${lng.toFixed(2)}`;
    const cached = envCache.get<{ name: string; country: string }>(key, true);
    if (cached) return cached.data;

    // Check if coordinates closely match one of our hotspots (within ~0.15 deg)
    for (const spot of WINTER_SMOG_HOTSPOTS) {
      if (Math.abs(spot.lat - lat) < 0.15 && Math.abs(spot.lng - lng) < 0.15) {
        const res = { name: spot.name, country: spot.country };
        envCache.set(key, res, 86400);
        return res;
      }
    }

    // Attempt reverse lookup via BigDataCloud client-free reverse geocode API
    try {
      const url = `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`;
      const res = await fetch(url, { signal: AbortSignal.timeout(3500) });
      if (res.ok) {
        const data = await res.json();
        const city = data.city || data.locality || data.principalSubdivision || 'Detected Location';
        const country = data.countryName || '';
        const resolved = { name: city, country };
        envCache.set(key, resolved, 86400);
        return resolved;
      }
    } catch {
      // Fallback
    }

    const fallback = { name: `Coordinates (${lat.toFixed(2)}, ${lng.toFixed(2)})`, country: '' };
    return fallback;
  }
}

export const locationService = new LocationService();
