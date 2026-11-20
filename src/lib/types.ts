export type AQISeverity = 
  | 'Good'
  | 'Moderate'
  | 'Unhealthy for Sensitive Groups'
  | 'Unhealthy'
  | 'Very Unhealthy'
  | 'Hazardous';

export interface PollutantDetail {
  code: string;
  name: string;
  value: number; // in µg/m³ (or ppm for CO)
  unit: string;
  whoStandard24h: number; // WHO recommended 24-hr limit
  epaStandard24h?: number;
  healthImpact: string;
  sources: string[];
  status: 'safe' | 'elevated' | 'hazardous';
}

export interface WeatherData {
  temperatureC: number;
  humidityPercent: number;
  windSpeedKmh: number;
  windDirectionDegrees: number;
  windDirectionCompass: string;
  atmosphericPressureHpa: number;
  boundaryLayerHeightMeters?: number;
  inversionRisk: 'Low' | 'Moderate' | 'High' | 'Severe';
  inversionExplanation: string;
}

export interface AirQualityData {
  locationName: string;
  country: string;
  coordinates: {
    lat: number;
    lng: number;
  };
  timestamp: string;
  aqi: number; // US EPA AQI standard (0 - 500+)
  severity: AQISeverity;
  dominantPollutant: string;
  summary: string;
  pollutants: {
    pm25: PollutantDetail;
    pm10: PollutantDetail;
    no2: PollutantDetail;
    o3: PollutantDetail;
    so2: PollutantDetail;
    co: PollutantDetail;
  };
  weather: WeatherData;
  hourlyForecast: Array<{
    time: string;
    aqi: number;
    pm25: number;
    severity: AQISeverity;
  }>;
  dataSource: {
    type: 'live' | 'demonstration';
    provider: string;
    details: string;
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
  applicableSeverity: AQISeverity[];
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
  };
  suggestedFollowUps?: string[];
}
