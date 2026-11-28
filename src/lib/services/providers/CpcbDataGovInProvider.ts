/**
 * CpcbDataGovInProvider
 *
 * Server-side data provider for the official CPCB Real-Time Air Quality Index dataset
 * published on India's Open Government Data platform (data.gov.in).
 *
 * Dataset: "Real-Time Air Quality Index from various locations"
 * Resource ID: 3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69
 * URL: https://data.gov.in/resource/real-time-air-quality-index-various-locations
 *
 * IMPORTANT:
 * - The API does NOT publish a precomputed AQI. It provides raw pollutant measurements.
 * - AQI values in this module are CALCULATED using CPCB Methodology from avg_value concentrations.
 * - Label: "Calculated using CPCB Methodology (data.gov.in)"
 * - India-only scope. No international stations.
 * - API key from process.env.DATA_GOV_IN_API_KEY (server-side only).
 * - Never log or expose the API key.
 */

import { calculateIndianCpcbAqi } from '../../aqi-classification.ts';
import type { CpcbStationObservation, DataGovInRecord, DataGovInApiResponse } from '../../types-cpcb.ts';
import { DataGovInApiResponseSchema } from '../../schemas-cpcb.ts';

// ─── Constants ───────────────────────────────────────────────────────────────

const API_BASE_URL = 'https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69';

const REQUEST_TIMEOUT_MS = 15000;
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 1000;
export const CPCB_FRESHNESS_THRESHOLDS = {
  freshMinutes: Number(process.env.CPCB_FRESH_MINUTES ?? 60),
  delayedMinutes: Number(process.env.CPCB_DELAYED_MINUTES ?? 180),
  staleMinutes: Number(process.env.CPCB_STALE_MINUTES ?? 720),
};

// Pollutant field mapping from API pollutant_id to CPCB calculator keys
const POLLUTANT_ID_MAP: Record<string, string> = {
  'PM2.5': 'pm25',
  'PM10': 'pm10',
  'NO2': 'no2',
  'OZONE': 'o3',
  'SO2': 'so2',
  'CO': 'co',
  'NH3': 'nh3',
};

// ─── Error Types ─────────────────────────────────────────────────────────────

export class ProviderUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ProviderUnavailableError';
  }
}

export class ProviderAuthError extends Error {
  constructor() {
    super('CPCB data.gov.in API authentication failed. Check DATA_GOV_IN_API_KEY.');
    this.name = 'ProviderAuthError';
  }
}

export class ProviderRateLimitError extends Error {
  constructor() {
    super('CPCB data.gov.in API rate limit exceeded (429). Retry after backoff.');
    this.name = 'ProviderRateLimitError';
  }
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function getApiKey(): string {
  const key = process.env.DATA_GOV_IN_API_KEY;
  if (key && key.trim() && key !== 'your_api_key_here') {
    return key.trim();
  }
  const devKey = process.env.DATA_GOV_IN_DEV_KEY;
  if (devKey && devKey.trim() && devKey !== 'your_api_key_here') {
    return devKey.trim();
  }
  throw new ProviderUnavailableError(
    'DATA_GOV_IN_API_KEY is not configured. CPCB data unavailable. ' +
    'Register at https://data.gov.in/user/register to obtain a key.'
  );
}

function logCpcbDiagnostic(event: string, detail: Record<string, unknown>): void {
  if (process.env.NODE_ENV === 'test') return;
  console.info(JSON.stringify({ service: 'cpcb_provider', event, ...detail }));
}

/**
 * Slugify a station name into a stable station ID.
 * e.g. "Lingraj Mandir, Bhubaneswar - OSPCB" → "lingraj-mandir-bhubaneswar-ospcb"
 */
export function slugifyStationId(stationName: string): string {
  return stationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Extract operating agency from the station name suffix.
 * "Lingraj Mandir, Bhubaneswar - OSPCB" → "OSPCB"
 */
function extractOperatingAgency(stationName: string): string {
  const match = stationName.match(/-\s*([A-Z]{2,10})\s*$/);
  return match ? match[1] : 'CPCB';
}

/**
 * Parse last_update string from API: "DD-MM-YYYY HH:mm:ss" → ISO 8601 string.
 * Returns null if parsing fails.
 */
export function parseLastUpdate(lastUpdate: string): string | null {
  // Format: "26-11-2026 00:00:00"
  const match = lastUpdate.match(/^(\d{2})-(\d{2})-(\d{4})\s+(\d{2}):(\d{2}):(\d{2})$/);
  if (!match) return null;
  const [, dd, mm, yyyy, hh, min, ss] = match;
  // Build ISO string — API times are in IST (UTC+5:30) but API doesn't specify — treat as IST
  const isoString = `${yyyy}-${mm}-${dd}T${hh}:${min}:${ss}+05:30`;
  const parsed = new Date(isoString);
  if (isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

/**
 * Determine freshness status based on observation timestamp (IST-aware).
 */
function getFreshnessStatus(
  observationTimestamp: string | null
): 'live' | 'recent' | 'delayed' | 'stale' | 'unknown' {
  if (!observationTimestamp) return 'unknown';
  const obs = new Date(observationTimestamp);
  if (isNaN(obs.getTime())) return 'unknown';
  const diffMs = Date.now() - obs.getTime();
  const diffMinutes = diffMs / (1000 * 60);
  if (diffMinutes < CPCB_FRESHNESS_THRESHOLDS.freshMinutes) return 'live';
  if (diffMinutes < CPCB_FRESHNESS_THRESHOLDS.delayedMinutes) return 'recent';
  if (diffMinutes < CPCB_FRESHNESS_THRESHOLDS.staleMinutes) return 'delayed';
  return 'stale';
}

/**
 * Parse a pollutant avg_value from the API.
 * Returns null if the value is "NA", empty, or non-numeric.
 * Never returns 0 for a missing value.
 */
function parsePollutantValue(raw: string | number | null | undefined): number | null {
  if (raw === null || raw === undefined) return null;
  const str = String(raw).trim().toUpperCase();
  if (str === '' || str === 'NA' || str === 'N/A' || str === 'NULL') return null;
  const num = parseFloat(str);
  if (isNaN(num)) return null;
  return num;
}

/**
 * Haversine distance between two lat/lng points in km.
 */
export function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function stationMatchesLocation(
  stationCity: string,
  stationState: string,
  selectedCity: string,
  selectedState?: string
): boolean {
  const normalizeCity = (value: string) => value.toLowerCase().replace(/\bncr\b/g, '').trim();
  const city = normalizeCity(stationCity);
  const selected = normalizeCity(selectedCity);
  const cityMatches = city.includes(selected) || selected.includes(city);
  const stateMatches =
    !selectedState ||
    stationState.trim().toLowerCase() === selectedState.trim().toLowerCase();
  return cityMatches && stateMatches;
}

// ─── Core Fetching ───────────────────────────────────────────────────────────

interface FetchParams {
  filters?: Record<string, string>;
  limit?: number;
  offset?: number;
  format?: string;
}

async function fetchRawRecords(params: FetchParams, attempt = 1): Promise<DataGovInApiResponse> {
  const apiKey = getApiKey();

  const url = new URL(API_BASE_URL);
  url.searchParams.set('api-key', apiKey);
  url.searchParams.set('format', params.format ?? 'json');
  url.searchParams.set('limit', String(params.limit ?? 100));
  if (params.offset !== undefined) url.searchParams.set('offset', String(params.offset));
  if (params.filters) {
    for (const [key, value] of Object.entries(params.filters)) {
      url.searchParams.set(`filters[${key}]`, value);
    }
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': 'BreatheWise/1.0 (Environmental Intelligence Platform)',
      },
      // Note: API key is in URL params, not Authorization header, as required by data.gov.in
    });
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ProviderUnavailableError(`CPCB API request timed out after ${REQUEST_TIMEOUT_MS}ms.`);
    }
    if (attempt < MAX_RETRIES) {
      await sleep(RETRY_BASE_DELAY_MS * attempt);
      return fetchRawRecords(params, attempt + 1);
    }
    throw new ProviderUnavailableError(`CPCB API network error after ${MAX_RETRIES} attempts: ${String(err)}`);
  } finally {
    clearTimeout(timeoutId);
  }

  if (response.status === 401 || response.status === 403) {
    throw new ProviderAuthError();
  }

  if (response.status === 429) {
    if (attempt < MAX_RETRIES) {
      const delay = RETRY_BASE_DELAY_MS * 2 ** attempt;
      await sleep(delay);
      return fetchRawRecords(params, attempt + 1);
    }
    throw new ProviderRateLimitError();
  }

  if (!response.ok) {
    if (attempt < MAX_RETRIES) {
      await sleep(RETRY_BASE_DELAY_MS * attempt);
      return fetchRawRecords(params, attempt + 1);
    }
    throw new ProviderUnavailableError(
      `CPCB API returned HTTP ${response.status}. Data unavailable.`
    );
  }

  let json: unknown;
  try {
    json = await response.json();
  } catch {
    throw new ProviderUnavailableError('CPCB API returned malformed JSON. Data unavailable.');
  }

  const parsed = DataGovInApiResponseSchema.safeParse(json);
  if (!parsed.success) {
    logCpcbDiagnostic('schema_validation_failed', {
      filters: params.filters ?? null,
      offset: params.offset ?? 0,
      error: parsed.error.issues.slice(0, 3).map((i) => `${i.path.join('.')}:${i.message}`),
    });
    throw new ProviderUnavailableError(
      'CPCB API response failed schema validation. Data unavailable. ' +
      parsed.error.message
    );
  }

  logCpcbDiagnostic('provider_page_fetched', {
    httpStatus: response.status,
    filters: params.filters ?? null,
    offset: params.offset ?? 0,
    total: parsed.data.total ?? null,
    recordsReceived: parsed.data.records.length,
  });

  return parsed.data as DataGovInApiResponse;
}

async function fetchPaginatedRecords(
  params: Omit<FetchParams, 'offset'>,
  maxPages: number = 3,
  stopWhen?: (accumulated: DataGovInRecord[]) => boolean
): Promise<{ records: DataGovInRecord[]; total: number }> {
  const accumulated: DataGovInRecord[] = [];
  let offset = 0;
  let total = 0;

  for (let pageIndex = 0; pageIndex < maxPages; pageIndex++) {
    const page = await fetchRawRecords({ ...params, offset });
    total = typeof page.total === 'number' ? page.total : Number(page.total ?? page.records.length);
    if (page.records.length === 0) break;

    accumulated.push(...page.records);
    offset += page.records.length;

    if (accumulated.length >= total) break;
    if (stopWhen && stopWhen(accumulated)) break;
    await sleep(250);
  }

  return { records: accumulated, total };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ─── Station Aggregation ─────────────────────────────────────────────────────

/**
 * Group raw API records (one per pollutant per station) into station objects.
 * Skips records with invalid or missing coordinates.
 */
function groupRecordsByStation(records: DataGovInRecord[]): Map<string, {
  stationName: string;
  city: string;
  state: string;
  country: string;
  latitude: number | null;
  longitude: number | null;
  lastUpdate: string | null;
  pollutants: Map<string, { min: number | null; max: number | null; avg: number | null }>;
}> {
  const stationMap = new Map<string, ReturnType<typeof groupRecordsByStation> extends Map<string, infer V> ? V : never>();

  for (const record of records) {
    const name = record.station;
    if (!name) continue;

    const lat = parsePollutantValue(record.latitude);
    const lng = parsePollutantValue(record.longitude);

    if (!stationMap.has(name)) {
      stationMap.set(name, {
        stationName: name,
        city: record.city ?? '',
        state: record.state ?? '',
        country: record.country ?? 'India',
        latitude: lat,
        longitude: lng,
        lastUpdate: record.last_update ?? null,
        pollutants: new Map(),
      });
    }

    const station = stationMap.get(name)!;

    // Update coordinates if previously missing
    if (station.latitude === null && lat !== null) station.latitude = lat;
    if (station.longitude === null && lng !== null) station.longitude = lng;
    // Keep the latest parsed last_update; lexical DD-MM-YYYY comparison is not chronological.
    if (record.last_update) {
      const candidateIso = parseLastUpdate(record.last_update);
      const currentIso = station.lastUpdate ? parseLastUpdate(station.lastUpdate) : null;
      if (candidateIso && (!currentIso || new Date(candidateIso).getTime() > new Date(currentIso).getTime())) {
        station.lastUpdate = record.last_update;
      } else if (!candidateIso && !station.lastUpdate) {
        station.lastUpdate = record.last_update;
      }
    }

    const pollutantId = record.pollutant_id?.trim();
    if (!pollutantId) continue;

    const avg = parsePollutantValue(record.avg_value);
    const min = parsePollutantValue(record.min_value);
    const max = parsePollutantValue(record.max_value);

    station.pollutants.set(pollutantId, { min, max, avg });
  }

  return stationMap;
}

/**
 * Convert a grouped station entry into a CpcbStationObservation.
 */
function buildStationObservation(
  stationData: ReturnType<typeof groupRecordsByStation> extends Map<string, infer V> ? V : never,
  retrievalTimestamp: string
): CpcbStationObservation | null {
  const { stationName, city, state, country, latitude, longitude, lastUpdate, pollutants } = stationData;

  // Skip stations with no valid coordinates
  if (latitude === null || longitude === null || isNaN(latitude) || isNaN(longitude)) {
    return null;
  }

  // Build pollutant measurements record
  const pollutantMeasurements: CpcbStationObservation['pollutantMeasurements'] = {};
  Array.from(pollutants.entries()).forEach(([pollutantId, values]) => {
    const unit = pollutantId === 'CO' ? 'mg/m³' : 'µg/m³';
    pollutantMeasurements[pollutantId] = {
      min: values.min,
      max: values.max,
      avg: values.avg,
      unit,
    };
  });

  // Build input for CPCB AQI calculator
  const aqiInput: Record<string, number | null> = {};
  for (const [pollutantId, codeKey] of Object.entries(POLLUTANT_ID_MAP)) {
    if (pollutants.has(pollutantId)) {
      const val = pollutants.get(pollutantId)!.avg;
      if (val !== null) {
        // CO: convert µg/m³ → mg/m³ (CPCB breakpoints use mg/m³)
        aqiInput[codeKey] = pollutantId === 'CO' ? val / 1000 : val;
      } else {
        aqiInput[codeKey] = null;
      }
    }
  }

  // Calculate AQI using the existing CPCB methodology engine
  const aqiResult = calculateIndianCpcbAqi(aqiInput);

  const hasEnoughPollutants = Object.values(aqiInput).filter((v) => v !== null && v !== undefined).length >= 3;
  const hasPM = aqiInput['pm25'] !== null || aqiInput['pm10'] !== null;

  let dataQualityStatus: CpcbStationObservation['dataQualityStatus'];
  if (!hasEnoughPollutants) {
    dataQualityStatus = 'insufficient_pollutants';
  } else if (!hasPM) {
    dataQualityStatus = 'insufficient_pollutants';
  } else if (aqiResult.overallAqi !== null) {
    dataQualityStatus = 'valid';
  } else {
    dataQualityStatus = 'partial';
  }

  const observationTimestamp = lastUpdate ? parseLastUpdate(lastUpdate) : null;
  const freshnessStatus = getFreshnessStatus(observationTimestamp);

  const complianceNote = aqiResult.isCpcbCompliant
    ? null
    : (aqiResult.nonComplianceReason ?? 'AQI calculation did not meet full CPCB criteria.');

  return {
    stationId: slugifyStationId(stationName),
    stationName,
    city,
    state,
    country,
    latitude,
    longitude,
    operatingAgency: extractOperatingAgency(stationName),
    aqiValue: aqiResult.overallAqi,
    aqiCategory: aqiResult.classification?.category ?? null,
    aqiScale: 'CPCB_NATIONAL_AQI',
    dominantPollutant: aqiResult.dominantPollutant,
    pollutantMeasurements,
    pollutantSubIndices: aqiResult.subIndices,
    isCpcbCompliant: aqiResult.isCpcbCompliant,
    complianceNote,
    provider: 'data.gov.in/CPCB',
    measurementType: 'cpcb_methodology_calculated',
    observationTimestamp: observationTimestamp ?? 'unknown',
    retrievalTimestamp,
    freshnessStatus,
    dataQualityStatus,
  };
}

// ─── Public Provider Class ────────────────────────────────────────────────────

export class CpcbDataGovInProvider {
  private static instance: CpcbDataGovInProvider;

  public static getInstance(): CpcbDataGovInProvider {
    if (!CpcbDataGovInProvider.instance) {
      CpcbDataGovInProvider.instance = new CpcbDataGovInProvider();
    }
    return CpcbDataGovInProvider.instance;
  }

  public distanceBetween(lat1: number, lng1: number, lat2: number, lng2: number): number {
    return haversineKm(lat1, lng1, lat2, lng2);
  }

  async fetchStationsByCities(
    targets: ReadonlyArray<{ city: string; state: string }>
  ): Promise<
    Array<{
      city: string;
      state: string;
      stations: CpcbStationObservation[];
      discoveredCount?: number;
      unavailableReason?: string;
      providerError?: boolean;
    }>
  > {
    const retrievalTimestamp = new Date().toISOString();
    const probe = await fetchRawRecords({ limit: 2000 });
    const probeTotal = typeof probe.total === 'number' ? probe.total : Number(probe.total ?? probe.records.length);

    // If a single response returned the full dataset (e.g. unit tests or unthrottled key), group directly.
    if (probe.records.length >= probeTotal || probe.records.length > 50) {
      const grouped = groupRecordsByStation(probe.records);
      const targetStateMap = new Map(
        targets.map((target) => [target.city.toLowerCase(), target])
      );
      const stationsByCity = new Map<string, CpcbStationObservation[]>();
      let rejectedCount = 0;

      for (const stationData of grouped.values()) {
        const normalizedCity = stationData.city.toLowerCase();
        const target = targetStateMap.get(normalizedCity);
        if (!target) continue;
        if (
          target.state &&
          stationData.state &&
          target.state.toLowerCase() !== stationData.state.toLowerCase()
        ) {
          continue;
        }
        const observation = buildStationObservation(stationData, retrievalTimestamp);
        if (!observation) {
          rejectedCount++;
          continue;
        }
        const cityStations = stationsByCity.get(target.city) || [];
        cityStations.push(observation);
        stationsByCity.set(target.city, cityStations);
      }

      logCpcbDiagnostic('cities_bulk_grouped', {
        recordsReceived: probe.records.length,
        stationsGrouped: grouped.size,
        rejectedMissingCoords: rejectedCount,
      });

      return targets.map((target) => {
        const all = stationsByCity.get(target.city) || [];
        const valid = all
          .filter((station) => station.aqiValue !== null)
          .sort((a, b) => (b.aqiValue ?? -1) - (a.aqiValue ?? -1));
        return {
          city: target.city,
          state: target.state,
          stations: valid,
          discoveredCount: all.length,
        };
      });
    }

    // data.gov.in capped the bulk response (typically count=10 out of ~4000).
    // Query each target city with polite pacing + pagination so every city gets real station data.
    const results: Array<{
      city: string;
      state: string;
      stations: CpcbStationObservation[];
      discoveredCount: number;
      unavailableReason?: string;
      providerError?: boolean;
    }> = [];

    for (let i = 0; i < targets.length; i++) {
      const target = targets[i];
      if (i > 0) await sleep(350);

      try {
        const { records } = await fetchPaginatedRecords(
          {
            filters: {
              ...(target.state ? { state: target.state } : {}),
              city: target.city,
            },
            limit: 100,
          },
          3,
          (acc) => {
            const groupedSoFar = groupRecordsByStation(acc);
            for (const st of groupedSoFar.values()) {
              const built = buildStationObservation(st, retrievalTimestamp);
              if (built && built.aqiValue !== null) return true;
            }
            return false;
          }
        );

        const grouped = groupRecordsByStation(records);
        const allStations: CpcbStationObservation[] = [];
        let rejected = 0;
        for (const st of grouped.values()) {
          if (!stationMatchesLocation(st.city, st.state, target.city, target.state)) continue;
          const obs = buildStationObservation(st, retrievalTimestamp);
          if (!obs) {
            rejected++;
            continue;
          }
          allStations.push(obs);
        }

        const validStations = allStations
          .filter((s) => s.aqiValue !== null)
          .sort((a, b) => (b.aqiValue ?? -1) - (a.aqiValue ?? -1));

        logCpcbDiagnostic('city_fetch_complete', {
          city: target.city,
          state: target.state,
          recordsReceived: records.length,
          discoveredStations: allStations.length,
          validStations: validStations.length,
          rejectedMissingCoords: rejected,
        });

        results.push({
          city: target.city,
          state: target.state,
          stations: validStations.length > 0 ? validStations : allStations,
          discoveredCount: allStations.length,
          ...(allStations.length === 0
            ? { unavailableReason: `No CPCB monitoring station returned for ${target.city}.` }
            : validStations.length === 0
              ? { unavailableReason: `${allStations.length} station(s) discovered in ${target.city}, but pollutant observations are currently NA / insufficient for NAQI.` }
              : {}),
        });
      } catch (err) {
        const reason =
          err instanceof ProviderRateLimitError
            ? 'CPCB provider rate-limited (HTTP 429) during multi-city refresh.'
            : err instanceof ProviderUnavailableError
              ? err.message
              : 'CPCB provider temporarily unavailable.';
        logCpcbDiagnostic('city_fetch_failed', {
          city: target.city,
          state: target.state,
          error: reason,
        });
        results.push({
          city: target.city,
          state: target.state,
          stations: [],
          discoveredCount: 0,
          unavailableReason: reason,
          providerError: true,
        });
      }
    }

    return results;
  }

  /**
   * Fetch all CPCB stations for a specific city and state.
   * Returns an array of CpcbStationObservation (one per monitoring station).
   */
  async fetchStationsByCity(state: string, city: string): Promise<CpcbStationObservation[]> {
    const filters: Record<string, string> = {};
    if (state) filters['state'] = state;
    if (city) filters['city'] = city;

    const { records } = await fetchPaginatedRecords({ filters, limit: 500 }, 3);
    const retrievalTimestamp = new Date().toISOString();

    const grouped = groupRecordsByStation(records);
    const stations: CpcbStationObservation[] = [];
    Array.from(grouped.values()).forEach((stationData) => {
      const obs = buildStationObservation(stationData, retrievalTimestamp);
      if (obs) stations.push(obs);
    });
    return stations;
  }

  /**
   * Fetch all CPCB stations for a state.
   * Large states may have many stations — limit is applied server-side.
   */
  async fetchStationsByState(state: string, limit: number = 200): Promise<CpcbStationObservation[]> {
    const response = await fetchRawRecords({
      filters: { state },
      limit: Math.min(limit * 10, 1000), // over-fetch to group by station
    });
    const retrievalTimestamp = new Date().toISOString();

    const grouped = groupRecordsByStation(response.records);
    const stations: CpcbStationObservation[] = [];
    Array.from(grouped.values()).forEach((stationData) => {
      const obs = buildStationObservation(stationData, retrievalTimestamp);
      if (obs) stations.push(obs);
    });
    return stations.slice(0, limit);
  }

  /**
   * Fetch nearest stations to a given lat/lng coordinate within radiusKm.
   * Fetches a broad set from the API (all India, paginated), then filters by distance.
   * Returns up to 5 nearest stations sorted by distance ascending.
   */
  async fetchNearestStations(
    lat: number,
    lng: number,
    radiusKm: number = 100
  ): Promise<CpcbStationObservation[]> {
    // Fetch broad set — all India, first 2000 records (covers most stations)
    const response = await fetchRawRecords({ limit: 2000 });
    const retrievalTimestamp = new Date().toISOString();

    const grouped = groupRecordsByStation(response.records);
    const candidates: Array<{ station: CpcbStationObservation; distanceKm: number }> = [];

    Array.from(grouped.values()).forEach((stationData) => {
      if (stationData.latitude === null || stationData.longitude === null) return;
      const dist = haversineKm(lat, lng, stationData.latitude, stationData.longitude);
      if (dist <= radiusKm) {
        const obs = buildStationObservation(stationData, retrievalTimestamp);
        if (obs) candidates.push({ station: obs, distanceKm: dist });
      }
    });

    candidates.sort((a, b) => a.distanceKm - b.distanceKm);
    return candidates.slice(0, 5).map((c) => c.station);
  }

  /**
   * Fetch a single station by its slugified station ID.
   * Returns null if no matching station is found.
   */
  async fetchStationById(stationId: string): Promise<CpcbStationObservation | null> {
    // Fetch all records — the API doesn't support filtering by station name directly
    // We fetch and find by slugified ID
    // For efficiency, fetch broad set
    const response = await fetchRawRecords({ limit: 2000 });
    const retrievalTimestamp = new Date().toISOString();

    const grouped = groupRecordsByStation(response.records);
    const stationList = Array.from(grouped.values());
    for (let i = 0; i < stationList.length; i++) {
      const stationData = stationList[i];
      if (slugifyStationId(stationData.stationName) === stationId) {
        return buildStationObservation(stationData, retrievalTimestamp);
      }
    }
    return null;
  }

  /**
   * Fetch all stations for a city across all states.
   * Useful when state is unknown — searches by city name only.
   */
  async fetchStationsByCity_AnyState(city: string): Promise<CpcbStationObservation[]> {
    const { records } = await fetchPaginatedRecords({ filters: { city }, limit: 500 }, 3);
    const retrievalTimestamp = new Date().toISOString();

    const grouped = groupRecordsByStation(records);
    const stations: CpcbStationObservation[] = [];
    Array.from(grouped.values()).forEach((stationData) => {
      const obs = buildStationObservation(stationData, retrievalTimestamp);
      if (obs) stations.push(obs);
    });
    return stations;
  }
}

export const cpcbProvider = CpcbDataGovInProvider.getInstance();
