import { locationService, LocationInfo, WINTER_SMOG_HOTSPOTS } from './providers/LocationService.ts';

export type LocationSearchResult = LocationInfo;
export const PRESET_URBAN_LOCATIONS = WINTER_SMOG_HOTSPOTS;

export async function searchLocations(query: string): Promise<LocationSearchResult[]> {
  return locationService.searchLocations(query);
}
