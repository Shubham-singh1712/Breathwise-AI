import type { AQIScaleId, ClassificationResult } from './aqi-classification.ts';

export type AQISeverity =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Poor'
  | 'Unhealthy'
  | 'Very Poor'
  | 'Very Unhealthy'
  | 'Severe'
  | 'Hazardous';

export interface PollutantDetail {
  code: string;
  name: string;
  value: number | null; // in µg/m³ (or mg/m³ for CO). null if missing/offline. Never 0 when missing!
  unit: string;
  whoStandard24h: number; // WHO recommended 24-hr limit
  epaStandard24h?: number;
  cpcbStandard24h?: number;
  healthImpact: string;
  sources: string[];
  status: 'safe' | 'elevated' | 'hazardous' | 'unavailable';
  subIndex?: number | null;
}

export interface WeatherData {
  temperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  windDirectionDegrees: number;
  windDirectionCompass: string;
  atmosphericPressureHpa: number;
  precipitationMm?: number;
  precipitationProbabilityPercent?: number;
  weatherCode?: number;
  weatherConditionLabel?: string;
  inversionRisk: 'Low' | 'Moderate' | 'High' | 'Severe';
  inversionExplanation: string;
  weatherPollutionSeparationDisclaimer: string;
}

export interface HourlyForecastPoint {
  timeIso: string;
  timeDisplay: string;
  usAqi?: number | null;
  cpcbAqi?: number | null;
  pm25?: number | null;
  pm10?: number | null;
  severityLabel: string;
  isForecastSimulation: true;
}

export interface AirQualityData {
  locationName: string;
  locality?: string;
  region?: string;
  country: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  observationTimestamp: string;
  timestamp: string; // backwards compatibility
  freshness: {
    isStale: boolean;
    minutesOld: number;
    label: string;
  };
  // Active AQI configuration
  activeScale: AQIScaleId;
  aqi: number; // Active AQI value
  severity: AQISeverity;
  dominantPollutant: string;
  summary: string;
  // Multi-scale classifications
  scales: {
    us_epa: ClassificationResult;
    in_cpcb: ClassificationResult;
    eu_eaqi?: ClassificationResult;
  };
  pollutants: {
    pm25: PollutantDetail;
    pm10: PollutantDetail;
    no2: PollutantDetail;
    o3: PollutantDetail;
    so2: PollutantDetail;
    co: PollutantDetail;
  };
  weather: WeatherData;
  hourlyForecast: Array<{ time: string; aqi: number; pm25: number | null; severity: string }>;
  forecastHourly?: HourlyForecastPoint[];
  dataSource: {
    type: 'live' | 'demonstration';
    provider: string;
    details: string;
    cacheStatus?: 'fresh' | 'cached' | 'stale_fallback' | 'demonstration';
    retrievalLatencyMs?: number;
  };
}

export type CommuteMethod = 'walk' | 'bicycle' | 'metro_train' | 'bus' | 'car_solo' | 'carpool' | 'remote_work';

export type OutdoorActivityLevel = 'minimal' | 'moderate' | 'high_intensity';

export interface UserProfile {
  locationName: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  commuteMethod: CommuteMethod;
  dailyOutdoorTimeHours: number;
  outdoorActivityLevel: OutdoorActivityLevel;
  preferredAqiScale?: AQIScaleId;
  householdContext: {
    hasInfantsOrChildren: boolean;
    hasElderlyMembers: boolean;
    hasRespiratoryCondition: boolean; // asthma, COPD, bronchitis
    hasHeartCondition: boolean;
    petsGoOutdoors: boolean;
  };
  personalPreferences: {
    maskPreference: 'willing_to_wear' | 'only_severe' | 'unwilling';
    hasHomeAirPurifier: boolean;
    purifierHePaRated: boolean;
    canWorkFromHome: boolean;
    hasIndoorPlants: boolean;
  };
  lastUpdated?: string;
}

// New types for Phase 4
/**
 * Record of a user completing a specific sustainable action.
 * Only actions that the user explicitly records are stored.
 */
export interface UserActionRecord {
  id: string; // uuid
  userId: string; // reference to user (could be email or internal id)
  actionType: 'commute' | 'indoor' | 'routine' | 'community';
  category: string; // e.g., 'public_transport', 'ventilation', 'tree_planting'
  timestamp: string; // ISO
  details: Record<string, any>; // arbitrary JSON with action specifics (distance, mode, etc.)
}

/**
 * Reference emission factor for a transport mode.
 */
export interface ImpactFactorReference {
  mode: string; // e.g., 'car', 'bus', 'bicycle', 'walk'
  unit: 'gCO2e_per_km';
  value: number; // g CO2e per km
  sourceUrl: string; // citation
  retrievedAt: string; // ISO timestamp
}

/**
 * Result of an impact calculation for a recorded action.
 */
export interface ImpactCalculation {
  id: string; // uuid
  actionId: string; // link to UserActionRecord
  estimatedEmissionAvoidedGrams?: number; // undefined if cannot calculate
  estimationMethod: 'reference_factor' | 'none';
  notes: string; // explanation, limitations
  calculatedAt: string; // ISO
}

/**
 * Community initiative definition.
 */
export interface CommunityInitiative {
  id: string; // uuid
  name: string;
  description: string;
  locationArea: string; // e.g., city or region
  category: 'clean_air' | 'tree_planting' | 'education' | 'ventilation' | string;
  dateTime?: string; // ISO if scheduled
  createdByUserId: string;
  createdAt: string;
}

/**
 * Membership linking a user to an initiative.
 */
export interface InitiativeMembership {
  id: string; // uuid
  initiativeId: string;
  userId: string;
  joinedAt: string;
}

/**
 * Activity performed within an initiative (e.g., participation record).
 */
export interface InitiativeActivity {
  id: string; // uuid
  initiativeId: string;
  userId: string;
  action: string; // description of what was done
  timestamp: string;
}

export interface DailyActionItem {
  id: string;
  category: 'routine' | 'commute' | 'outdoor' | 'household';
  title: string;
  description: string;
  actionType: 'recommended' | 'caution' | 'avoid';
  expectedEmissionReductionKgCo2e?: number;
  exposureReductionPercent?: number;
  benefits: string[];
  limitations: string[];
  applicableSeverity: string[];
}

export interface IndoorVentilationWindow {
  timeSlot: string; // e.g. "12:00 PM - 2:00 PM"
  suitability: 'recommended' | 'caution' | 'avoid';
  reason: string;
  estimatedOutdoorAqi: number;
}

export interface IndoorAdviceItem {
  id: string;
  title: string;
  type: 'ventilation' | 'purification' | 'source_control' | 'lifestyle';
  guidance: string;
  sensorDependent: boolean; // Clearly distinguish general advice from sensor-dependent
  sensorRequirement?: string;
  efficacy: 'High' | 'Medium' | 'Low';
  tips: string[];
}

export interface Recommendation {
  id: string;
  title: string;
  category: 'outdoor' | 'commute' | 'indoor' | 'routine' | 'family';
  description: string;
  reason: string;
  recommendedAction: string;
  priority: 'high' | 'medium' | 'low';
  timeWindow?: string;
  environmentalContext: string;
  limitations?: string;
  sourceReferences?: string[];
}

export interface AIChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  timestamp: string;
  text: string;
  reasoningSteps?: string[];
  dataContextUsed?: {
    location: string;
    aqi: number;
    dominantPollutant: string;
    profileContextApplied: string[];
    aqiScaleUsed?: string;
  };
  suggestedFollowUps?: string[];
}
