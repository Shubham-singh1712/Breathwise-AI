/**
 * CPCB Real-Time AQI Types
 *
 * Type definitions for the data.gov.in CPCB Real-Time Air Quality dataset integration.
 * These are distinct from the core AirQualityData type to maintain a clean separation
 * between the Open-Meteo atmospheric model data and official CPCB station observations.
 */

// ─── Raw API Response Types ───────────────────────────────────────────────────

/**
 * A single record from the data.gov.in CPCB dataset.
 * Each record represents ONE pollutant measurement at ONE station.
 * Multiple records must be grouped by station name to get full station data.
 */
export interface DataGovInRecord {
  country?: string;
  state?: string;
  city?: string;
  station: string;
  last_update?: string;    // Format: "DD-MM-YYYY HH:mm:ss"
  latitude?: string | number;
  longitude?: string | number;
  pollutant_id?: string;   // e.g. "PM2.5", "PM10", "NO2", "OZONE", "SO2", "CO", "NH3"
  min_value?: string | number;
  max_value?: string | number;
  avg_value?: string | number;  // "NA" if sensor offline; units vary by pollutant
}

export interface DataGovInApiResponse {
  total?: string | number;
  count?: string | number;
  limit?: string | number;
  offset?: string | number;
  records: DataGovInRecord[];
}

// ─── Processed Station Observation ───────────────────────────────────────────

/**
 * A fully processed CPCB station observation.
 * Represents one monitoring station with all available pollutants
 * and a calculated AQI using the CPCB Methodology.
 *
 * AQI values here are CALCULATED from avg_value concentrations per CPCB guidelines.
 * They are NOT published/official AQI values from CPCB — the API does not provide those.
 * Always label these as "Calculated using CPCB Methodology (data.gov.in)".
 */
export interface CpcbStationObservation {
  /** Slugified station identifier, derived from station name. No official code available. */
  stationId: string;

  /** Official station name from CPCB/data.gov.in, e.g. "Lingraj Mandir, Bhubaneswar - OSPCB" */
  stationName: string;

  city: string;
  state: string;
  country: string;

  latitude: number;
  longitude: number;

  /** Extracted from station name suffix, e.g. "OSPCB", "CPCB", "DPCC" */
  operatingAgency: string;

  /** Calculated AQI value. null if calculation criteria not met. */
  aqiValue: number | null;

  /** CPCB AQI category, e.g. "Moderate". null if AQI unavailable. */
  aqiCategory: string | null;

  /** Always CPCB_NATIONAL_AQI for this provider */
  aqiScale: 'CPCB_NATIONAL_AQI';

  /** The pollutant with the highest sub-index (the AQI driver). null if AQI unavailable. */
  dominantPollutant: string | null;

  /**
   * Raw pollutant measurements from the API.
   * Keys are API pollutant IDs: "PM2.5", "PM10", "NO2", "OZONE", "SO2", "CO", "NH3"
   * min/max/avg are null if the sensor returned "NA" or was offline.
   * CO is stored in its original API unit (likely µg/m³ from API, before ÷1000 conversion for AQI).
   */
  pollutantMeasurements: Record<string, {
    min: number | null;
    max: number | null;
    avg: number | null;
    unit: string;  // "µg/m³" for most; "mg/m³" for CO (after unit labelling)
  }>;

  /** CPCB sub-index for each valid pollutant. Keys use the calculator codes (pm25, pm10, etc.) */
  pollutantSubIndices: Record<string, number>;

  /**
   * Whether this observation satisfies full CPCB AQI compliance criteria:
   * - At least 3 pollutants measured
   * - At least one is PM2.5 or PM10
   */
  isCpcbCompliant: boolean;

  /** Why isCpcbCompliant is false. null when compliant. */
  complianceNote: string | null;

  /** Data source identifier */
  provider: 'data.gov.in/CPCB';

  /**
   * Measurement type declaration.
   * Always 'cpcb_methodology_calculated' — the API provides concentrations, not AQI.
   * AQI is calculated by BreatheWise using CPCB guidelines.
   */
  measurementType: 'cpcb_methodology_calculated';

  /** ISO timestamp of the CPCB observation (parsed from API last_update). "unknown" if unparseable. */
  observationTimestamp: string;

  /** ISO timestamp when BreatheWise retrieved this record from the API. */
  retrievalTimestamp: string;

  /** Data freshness relative to current time */
  freshnessStatus: 'live' | 'recent' | 'delayed' | 'stale' | 'unknown';

  /** Overall data quality assessment */
  dataQualityStatus: 'valid' | 'partial' | 'insufficient_pollutants' | 'unavailable';

  /** Raw API response included for debugging. Stripped in production responses. */
  rawProviderResponse?: object;
}
