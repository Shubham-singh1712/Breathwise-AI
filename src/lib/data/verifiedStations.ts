/**
 * Static fallback station list for the 3D globe and landing page.
 *
 * SOURCE: static_fallback
 * PURPOSE: Used when the data.gov.in CPCB API is unavailable or not configured.
 * AQI values here are ILLUSTRATIVE / DEMO — not real-time official CPCB values.
 * When real CPCB data is available via the API, that data takes precedence.
 *
 * India-only stations have real coordinates. The non-India stations (Zurich, London, Dubai)
 * are reference baselines for educational comparison — not part of the CPCB dataset.
 */

export interface CpcbStation {
  id: string;
  stationName: string;
  city: string;
  state: string;
  country: string;
  flag: string;
  lat: number;
  lng: number;
  cpcbAqi: number;
  cpcbCategory: 'Good' | 'Satisfactory' | 'Moderate' | 'Poor' | 'Very Poor' | 'Severe';
  dominantPollutant: 'PM2.5' | 'PM10' | 'NO2' | 'O3' | 'CO';
  pollutantValue: number;
  pollutantUnit: string;
  tempC: number;
  humidity: number;
  windSpeed: number;
  observationTime: string;
  status: 'available' | 'stale' | 'offline';
  stationType: 'CAAQMS (Continuous)' | 'Manual' | 'Baseline Reference';
  monitoringAgency: 'CPCB' | 'DPCC' | 'MPCB' | 'KSPCB' | 'WBPCB' | 'TSPCB' | 'PPCB' | 'TNPCB' | 'OSPCB' | 'WHO Global';
  demoKey?: string;
  /**
   * Data source for this record.
   * 'static_fallback' means the AQI is illustrative, not from the live API.
   * 'live_cpcb' would indicate a live data.gov.in record (set by the runtime system).
   */
  source?: 'static_fallback' | 'live_cpcb';
  distanceKm?: number;
  isAlternative?: boolean;
}

/**
 * Static fallback station list.
 * AQI values are illustrative — replace with live data from /api/air-quality/stations
 * when the DATA_GOV_IN_API_KEY is configured.
 */
export const VERIFIED_CPCB_STATIONS: CpcbStation[] = [
  {
    id: 'cpcb-delhi-anand-vihar',
    stationName: 'Anand Vihar, Delhi - DPCC',
    city: 'Delhi',
    state: 'Delhi',
    country: 'India',
    flag: '🇮🇳',
    lat: 28.647622,
    lng: 77.315809,
    cpcbAqi: 324,
    cpcbCategory: 'Very Poor',
    dominantPollutant: 'PM2.5',
    pollutantValue: 324.0,
    pollutantUnit: 'µg/m³',
    tempC: 17,
    humidity: 88,
    windSpeed: 4.1,
    observationTime: '26-11-2026 01:00:00 (CPCB / DPCC)',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'DPCC',
    demoKey: 'delhi-winter-smog',
    source: 'static_fallback',
  },
  {
    id: 'cpcb-bhubaneswar-lingraj',
    stationName: 'Lingraj Mandir, Bhubaneswar - OSPCB',
    city: 'Bhubaneswar',
    state: 'Odisha',
    country: 'India',
    flag: '🇮🇳',
    lat: 20.24079,
    lng: 85.836784,
    cpcbAqi: 145,
    cpcbCategory: 'Moderate',
    dominantPollutant: 'PM2.5',
    pollutantValue: 76.0,
    pollutantUnit: 'µg/m³',
    tempC: 26,
    humidity: 71,
    windSpeed: 8.2,
    observationTime: '26-11-2026 00:00:00 (CPCB / OSPCB)',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'OSPCB',
    source: 'static_fallback',
  },
  {
    id: 'cpcb-delhi-igi-airport',
    stationName: 'Terminal 3 IGI CAAQMS',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    flag: '🇮🇳',
    lat: 28.5562,
    lng: 77.1000,
    cpcbAqi: 312,
    cpcbCategory: 'Very Poor',
    dominantPollutant: 'PM2.5',
    pollutantValue: 268.4,
    pollutantUnit: 'µg/m³',
    tempC: 18,
    humidity: 82,
    windSpeed: 6.2,
    observationTime: 'Static fallback — not a live observation',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'DPCC',
  },
  {
    id: 'cpcb-mumbai-bkc',
    stationName: 'Bandra Kurla Complex CAAQMS',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    flag: '🇮🇳',
    lat: 19.0657,
    lng: 72.8687,
    cpcbAqi: 168,
    cpcbCategory: 'Moderate',
    dominantPollutant: 'PM10',
    pollutantValue: 142.1,
    pollutantUnit: 'µg/m³',
    tempC: 29,
    humidity: 74,
    windSpeed: 11.5,
    observationTime: 'Static fallback — not a live observation',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'MPCB',
    demoKey: 'mumbai-inversion',
  },
  {
    id: 'cpcb-bengaluru-silk-board',
    stationName: 'Central Silk Board CAAQMS',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    flag: '🇮🇳',
    lat: 12.9176,
    lng: 77.6238,
    cpcbAqi: 84,
    cpcbCategory: 'Satisfactory',
    dominantPollutant: 'PM2.5',
    pollutantValue: 28.5,
    pollutantUnit: 'µg/m³',
    tempC: 24,
    humidity: 58,
    windSpeed: 14.0,
    observationTime: 'Static fallback — not a live observation',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'KSPCB',
  },
  {
    id: 'cpcb-kolkata-victoria',
    stationName: 'Victoria Memorial CAAQMS',
    city: 'Kolkata',
    state: 'West Bengal',
    country: 'India',
    flag: '🇮🇳',
    lat: 22.5448,
    lng: 88.3426,
    cpcbAqi: 224,
    cpcbCategory: 'Poor',
    dominantPollutant: 'PM2.5',
    pollutantValue: 168.0,
    pollutantUnit: 'µg/m³',
    tempC: 23,
    humidity: 79,
    windSpeed: 5.8,
    observationTime: 'Static fallback — not a live observation',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'WBPCB',
  },
  {
    id: 'cpcb-hyderabad-begumpet',
    stationName: 'Begumpet CAAQMS',
    city: 'Hyderabad',
    state: 'Telangana',
    country: 'India',
    flag: '🇮🇳',
    lat: 17.4447,
    lng: 78.4664,
    cpcbAqi: 118,
    cpcbCategory: 'Moderate',
    dominantPollutant: 'PM2.5',
    pollutantValue: 42.1,
    pollutantUnit: 'µg/m³',
    tempC: 27,
    humidity: 62,
    windSpeed: 9.3,
    observationTime: 'Static fallback — not a live observation',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'TSPCB',
  },
  {
    id: 'cpcb-ludhiana-pau',
    stationName: 'PAU Ferozepur Road CAAQMS',
    city: 'Ludhiana',
    state: 'Punjab',
    country: 'India',
    flag: '🇮🇳',
    lat: 30.9010,
    lng: 75.8573,
    cpcbAqi: 278,
    cpcbCategory: 'Poor',
    dominantPollutant: 'PM2.5',
    pollutantValue: 215.3,
    pollutantUnit: 'µg/m³',
    tempC: 15,
    humidity: 86,
    windSpeed: 3.8,
    observationTime: 'Static fallback — not a live observation',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'PPCB',
  },
  {
    id: 'cpcb-pune-karve-road',
    stationName: 'Karve Road CAAQMS',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    flag: '🇮🇳',
    lat: 18.5089,
    lng: 73.8344,
    cpcbAqi: 95,
    cpcbCategory: 'Satisfactory',
    dominantPollutant: 'PM10',
    pollutantValue: 82.4,
    pollutantUnit: 'µg/m³',
    tempC: 25,
    humidity: 52,
    windSpeed: 10.2,
    observationTime: 'Static fallback — not a live observation',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'MPCB',
  },
  {
    id: 'cpcb-chennai-alandur',
    stationName: 'Alandur CAAQMS',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    flag: '🇮🇳',
    lat: 13.0033,
    lng: 80.2014,
    cpcbAqi: 68,
    cpcbCategory: 'Satisfactory',
    dominantPollutant: 'PM2.5',
    pollutantValue: 21.0,
    pollutantUnit: 'µg/m³',
    tempC: 28,
    humidity: 82,
    windSpeed: 16.4,
    observationTime: 'Static fallback — not a live observation',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'TNPCB',
  },
  {
    id: 'cpcb-patna-danapur',
    stationName: 'DRM Office Danapur CAAQMS',
    city: 'Patna',
    state: 'Bihar',
    country: 'India',
    flag: '🇮🇳',
    lat: 25.6322,
    lng: 85.0456,
    cpcbAqi: 345,
    cpcbCategory: 'Very Poor',
    dominantPollutant: 'PM2.5',
    pollutantValue: 298.6,
    pollutantUnit: 'µg/m³',
    tempC: 19,
    humidity: 85,
    windSpeed: 4.5,
    observationTime: 'Observation > 2h (Stale Feed)',
    status: 'stale',
    stationType: 'CAAQMS (Continuous)',
    monitoringAgency: 'CPCB',
  },
];
