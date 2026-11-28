import type { AirQualityData, UserProfile } from '../types.ts';

export type SafetyLevel = 'low' | 'elevated' | 'high' | 'critical' | 'unknown';

export interface SafetyAssessment {
  level: SafetyLevel;
  category: string;
  scale: AirQualityData['activeScale'];
  isStale: boolean;
  isMissing: boolean;
  isDemonstration: boolean;
  insufficientData: boolean;
  uncertaintyReason?: string;
}

const HIGH_CATEGORIES = new Set([
  'Unhealthy',
  'Unhealthy for Sensitive Groups',
  'Very Poor',
  'Severe',
  'Very Unhealthy',
  'Hazardous',
  'Extremely Poor',
]);

const ELEVATED_CATEGORIES = new Set([
  'Poor',
  'Unhealthy',
  'Unhealthy for Sensitive Groups',
  'Medium',
]);

function classifyCpcb(aqi: number): string {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}

function classifyUsEpa(aqi: number): string {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

function classifyEuropean(aqi: number): string {
  if (aqi <= 20) return 'Very Good';
  if (aqi <= 40) return 'Good';
  if (aqi <= 60) return 'Medium';
  if (aqi <= 80) return 'Poor';
  if (aqi <= 100) return 'Very Poor';
  return 'Extremely Poor';
}

export function normalizeSeverity(aq: AirQualityData): string {
  if (!Number.isFinite(aq.aqi)) return 'Unknown';
  if (aq.activeScale === 'in_cpcb') return aq.severity || classifyCpcb(aq.aqi);
  if (aq.activeScale === 'us_epa') return aq.severity || classifyUsEpa(aq.aqi);
  return aq.severity || classifyEuropean(aq.aqi);
}

export function assessAirQualitySafety(aq?: AirQualityData): SafetyAssessment {
  const scale = aq?.activeScale ?? 'in_cpcb';
  const category = aq ? normalizeSeverity(aq) : 'Unknown';
  const pollutantValues = aq?.pollutants
    ? [aq.pollutants.pm25, aq.pollutants.pm10, aq.pollutants.no2, aq.pollutants.o3, aq.pollutants.so2, aq.pollutants.co]
    : [];
  const isMissing =
    !aq ||
    !Number.isFinite(aq.aqi) ||
    aq.aqi < 0 ||
    !aq.pollutants ||
    pollutantValues.every((pollutant) => !pollutant || pollutant.value === null);
  const isStale = Boolean(aq?.freshness?.isStale);
  const isDemonstration = aq?.dataSource?.type === 'demonstration';

  let level: SafetyLevel = 'low';
  if (ELEVATED_CATEGORIES.has(category)) level = 'elevated';
  if (HIGH_CATEGORIES.has(category)) level = 'high';
  if (category === 'Severe' || category === 'Hazardous' || category === 'Extremely Poor') level = 'critical';
  if (category === 'Unknown') level = 'unknown';

  let uncertaintyReason: string | undefined;
  if (!aq) {
    uncertaintyReason = 'No current air-quality reading is available.';
  } else if (isMissing) {
    uncertaintyReason = 'The current pollutant reading is incomplete or unavailable.';
  } else if (isStale) {
    uncertaintyReason = `The observation is stale: ${aq.freshness.label}.`;
  } else if (isDemonstration) {
    uncertaintyReason = 'This value is a demonstration or calibrated scenario, not a live observation.';
  }

  return {
    level,
    category,
    scale,
    isStale,
    isMissing,
    isDemonstration,
    insufficientData: isMissing || isStale || isDemonstration,
    uncertaintyReason,
  };
}

export function hasVulnerableHousehold(profile?: UserProfile): boolean {
  return Boolean(
    profile?.householdContext.hasInfantsOrChildren ||
    profile?.householdContext.hasElderlyMembers ||
    profile?.householdContext.hasRespiratoryCondition ||
    profile?.householdContext.hasHeartCondition
  );
}
