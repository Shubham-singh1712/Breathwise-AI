import type { AQISeverity } from './types.ts';

export const WHO_STANDARDS_24H = {
  pm25: 15,   // µg/m³
  pm10: 45,   // µg/m³
  no2: 25,    // µg/m³
  o3: 100,    // µg/m³ (8-hour)
  so2: 40,    // µg/m³
  co: 4,      // mg/m³ (approx 3.5 ppm)
};

export function getAQISeverity(aqi: number): AQISeverity {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Moderate';
  if (aqi <= 150) return 'Unhealthy for Sensitive Groups';
  if (aqi <= 200) return 'Unhealthy';
  if (aqi <= 300) return 'Very Unhealthy';
  return 'Hazardous';
}

export function getAQIColor(aqi: number) {
  if (aqi <= 50) {
    return {
      bg: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-300 dark:border-emerald-800',
      badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      hex: '#10b981',
      ring: 'ring-emerald-500/20',
      gradient: 'from-emerald-50 to-emerald-100/50 dark:from-emerald-950/20 dark:to-emerald-900/10',
    };
  }
  if (aqi <= 100) {
    return {
      bg: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-300 dark:border-amber-800',
      badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
      hex: '#f59e0b',
      ring: 'ring-amber-500/20',
      gradient: 'from-amber-50 to-amber-100/50 dark:from-amber-950/20 dark:to-amber-900/10',
    };
  }
  if (aqi <= 150) {
    return {
      bg: 'bg-orange-500',
      text: 'text-orange-700 dark:text-orange-300',
      border: 'border-orange-300 dark:border-orange-800',
      badgeBg: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
      hex: '#f97316',
      ring: 'ring-orange-500/20',
      gradient: 'from-orange-50 to-orange-100/50 dark:from-orange-950/20 dark:to-orange-900/10',
    };
  }
  if (aqi <= 200) {
    return {
      bg: 'bg-rose-600',
      text: 'text-rose-700 dark:text-rose-300',
      border: 'border-rose-300 dark:border-rose-800',
      badgeBg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
      hex: '#e11d48',
      ring: 'ring-rose-500/20',
      gradient: 'from-rose-50 to-rose-100/50 dark:from-rose-950/20 dark:to-rose-900/10',
    };
  }
  if (aqi <= 300) {
    return {
      bg: 'bg-purple-600',
      text: 'text-purple-700 dark:text-purple-300',
      border: 'border-purple-300 dark:border-purple-800',
      badgeBg: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
      hex: '#9333ea',
      ring: 'ring-purple-500/20',
      gradient: 'from-purple-50 to-purple-100/50 dark:from-purple-950/20 dark:to-purple-900/10',
    };
  }
  return {
    bg: 'bg-red-950',
    text: 'text-rose-900 dark:text-rose-200',
    border: 'border-red-900 dark:border-red-800',
    badgeBg: 'bg-red-200 text-red-950 dark:bg-red-950 dark:text-rose-200',
    hex: '#450a0a',
    ring: 'ring-red-900/40',
    gradient: 'from-red-100 to-rose-200/50 dark:from-red-950/50 dark:to-zinc-900',
  };
}

export function getSeverityDescription(severity: AQISeverity): string {
  switch (severity) {
    case 'Good':
      return 'Air quality is satisfactory and poses little or no health risk. Ideal conditions for outdoor ventilation and physical exercise.';
    case 'Satisfactory':
      return 'Air quality is acceptable. Unusually sensitive individuals may experience minor breathing discomfort.';
    case 'Moderate':
      return 'Breathing discomfort to individuals with lung diseases (asthma) and heart conditions. Sensitive groups should reduce prolonged outdoor exertion.';
    case 'Unhealthy for Sensitive Groups':
      return 'Children, the elderly, and individuals with respiratory/cardiovascular disease should reduce prolonged outdoor exertion. General public is less likely to be affected.';
    case 'Poor':
    case 'Unhealthy':
      return 'Everyone may begin to experience health effects. Members of sensitive groups may experience more serious health effects. Outdoor exercise should be moved indoors.';
    case 'Very Poor':
    case 'Very Unhealthy':
      return 'Health alert: risk of respiratory illness is significantly increased for everyone. Avoid strenuous outdoor activity. Keep windows sealed and operate HEPA purifiers.';
    case 'Severe':
    case 'Hazardous':
      return 'Emergency conditions. The entire population is likely to be affected. Serious aggravation of heart or lung illness. Minimize all outdoor exposure, wear certified N95/FFP2 masks if transit is unavoidable.';
    default:
      return 'Variable air quality levels. Monitor real-time telemetry and protect sensitive individuals.';
  }
}

/**
 * Calculates US EPA AQI from PM2.5 concentration (in µg/m³)
 */
export function calculateAqiFromPm25(pm25: number): number {
  if (pm25 < 0) return 0;
  
  const breakpoints = [
    { cLow: 0.0, cHigh: 12.0, iLow: 0, iHigh: 50 },
    { cLow: 12.1, cHigh: 35.4, iLow: 51, iHigh: 100 },
    { cLow: 35.5, cHigh: 55.4, iLow: 101, iHigh: 150 },
    { cLow: 55.5, cHigh: 150.4, iLow: 151, iHigh: 200 },
    { cLow: 150.5, cHigh: 250.4, iLow: 201, iHigh: 300 },
    { cLow: 250.5, cHigh: 350.4, iLow: 301, iHigh: 400 },
    { cLow: 350.5, cHigh: 500.4, iLow: 401, iHigh: 500 },
  ];

  for (const bp of breakpoints) {
    if (pm25 <= bp.cHigh) {
      const aqi = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (pm25 - bp.cLow) + bp.iLow;
      return Math.round(aqi);
    }
  }

  // Above 500
  return Math.min(500 + Math.round((pm25 - 500.4) * 0.5), 800);
}

export function formatDegreesToCompass(deg: number): string {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round((deg % 360) / 22.5) % 16;
  return directions[index];
}

export function evaluateInversionRisk(
  temperatureC: number,
  windSpeedKmh: number,
  humidityPercent: number
): { risk: 'Low' | 'Moderate' | 'High' | 'Severe'; explanation: string } {
  // Winter temperature inversion characteristics:
  // Low ambient temperature, calm or light winds (< 6 km/h), high relative humidity (> 75%)
  if (temperatureC < 16 && windSpeedKmh < 7 && humidityPercent > 70) {
    return {
      risk: 'Severe',
      explanation: 'Stagnant boundary layer with calm surface winds (< 7 km/h) and high humidity. Pollutants are trapped close to street level beneath a cold air cap.',
    };
  }

  if (temperatureC < 20 && windSpeedKmh < 12 && humidityPercent > 60) {
    return {
      risk: 'High',
      explanation: 'Weak atmospheric dispersion. Cooler ground air inhibits vertical mixing, accumulating combustion particles near ground level.',
    };
  }

  if (windSpeedKmh < 18) {
    return {
      risk: 'Moderate',
      explanation: 'Moderate dispersion. Localized particulate buildup in urban street canyons, but regional airflow prevents extreme inversion.',
    };
  }

  return {
    risk: 'Low',
    explanation: 'Active atmospheric ventilation. Brisk surface winds promote turbulent vertical mixing and natural pollutant dispersal.',
  };
}

