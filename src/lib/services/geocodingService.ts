export interface LocationSearchResult {
  id: string;
  name: string;
  region: string;
  country: string;
  lat: number;
  lng: number;
  isSmogHotspot?: boolean;
}

export const PRESET_URBAN_LOCATIONS: LocationSearchResult[] = [
  { id: 'delhi', name: 'Delhi NCR', region: 'National Capital Territory', country: 'India', lat: 28.6139, lng: 77.2090, isSmogHotspot: true },
  { id: 'lahore', name: 'Lahore', region: 'Punjab', country: 'Pakistan', lat: 31.5497, lng: 74.3436, isSmogHotspot: true },
  { id: 'beijing', name: 'Beijing', region: 'Beijing', country: 'China', lat: 39.9042, lng: 116.4074, isSmogHotspot: true },
  { id: 'slc', name: 'Salt Lake City', region: 'Utah', country: 'United States', lat: 40.7608, lng: -111.8910, isSmogHotspot: true },
  { id: 'milan', name: 'Milan (Po Valley)', region: 'Lombardy', country: 'Italy', lat: 45.4642, lng: 9.1900, isSmogHotspot: true },
  { id: 'london', name: 'London', region: 'Greater London', country: 'United Kingdom', lat: 51.5074, lng: -0.1278 },
  { id: 'zurich', name: 'Zurich', region: 'Zurich', country: 'Switzerland', lat: 47.3769, lng: 8.5417 },
  { id: 'tokyo', name: 'Tokyo', region: 'Kanto', country: 'Japan', lat: 35.6762, lng: 139.6503 },
  { id: 'kathmandu', name: 'Kathmandu', region: 'Bagmati', country: 'Nepal', lat: 27.7172, lng: 85.3240, isSmogHotspot: true },
];

export async function searchLocations(query: string): Promise<LocationSearchResult[]> {
  const cleanQ = query.trim().toLowerCase();
  if (!cleanQ || cleanQ.length < 2) {
    return PRESET_URBAN_LOCATIONS.slice(0, 5);
  }

  try {
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanQ)}&count=6&language=en&format=json`;
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results) && data.results.length > 0) {
        return data.results.map((r: { id: number; name: string; admin1?: string; country?: string; latitude: number; longitude: number }) => ({
          id: String(r.id),
          name: r.name,
          region: r.admin1 || '',
          country: r.country || '',
          lat: r.latitude,
          lng: r.longitude,
        }));
      }
    }
  } catch {
    // If external geocoding fails, search presets
  }

  // Fallback to searching presets
  const matched = PRESET_URBAN_LOCATIONS.filter(
    (loc) => loc.name.toLowerCase().includes(cleanQ) || loc.country.toLowerCase().includes(cleanQ) || loc.region.toLowerCase().includes(cleanQ)
  );
  return matched.length > 0 ? matched : PRESET_URBAN_LOCATIONS.slice(0, 5);
}
