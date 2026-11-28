export type AQIScaleId = 'in_cpcb' | 'us_epa' | 'eu_eaqi';

export interface AQIScaleConfig {
  id: AQIScaleId;
  name: string;
  fullName: string;
  standardAgency: string;
  maxScaleValue: number;
  description: string;
}

export const AQI_SCALES: Record<AQIScaleId, AQIScaleConfig> = {
  in_cpcb: {
    id: 'in_cpcb',
    name: 'Indian CPCB NAQI',
    fullName: 'Central Pollution Control Board National Air Quality Index (India)',
    standardAgency: 'Ministry of Environment, Forest and Climate Change (India)',
    maxScaleValue: 500,
    description: 'Official Indian national standard. Computed using sub-indices across monitored pollutants (requires at least 3 pollutants, including PM2.5 or PM10).',
  },
  us_epa: {
    id: 'us_epa',
    name: 'US EPA AQI',
    fullName: 'United States Environmental Protection Agency Air Quality Index',
    standardAgency: 'United States EPA',
    maxScaleValue: 500,
    description: 'Standardized index based on Clean Air Act criteria pollutants (PM2.5, PM10, O3, NO2, SO2, CO).',
  },
  eu_eaqi: {
    id: 'eu_eaqi',
    name: 'European AQI (EU)',
    fullName: 'European Air Quality Index',
    standardAgency: 'European Environment Agency (EEA)',
    maxScaleValue: 120,
    description: 'Index reflecting short-term air quality status based on 5 key pollutants across European monitoring networks.',
  },
};

export interface AQICategoryInfo {
  category: string;
  min: number;
  max: number;
  colorClass: {
    bg: string;
    text: string;
    border: string;
    badgeBg: string;
    hex: string;
    ring: string;
    gradient: string;
  };
  healthAdvisory: string;
  sensitiveGroupAdvisory: string;
}

// -------------------------------------------------------------
// Indian CPCB AQI Breakpoints & Categories
// -------------------------------------------------------------
export const CPCB_CATEGORIES: AQICategoryInfo[] = [
  {
    category: 'Good',
    min: 0,
    max: 50,
    colorClass: {
      bg: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-300 dark:border-emerald-800',
      badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      hex: '#10b981',
      ring: 'ring-emerald-500/20',
      gradient: 'from-emerald-50 to-emerald-100/50 dark:from-emerald-950/20 dark:to-emerald-900/10',
    },
    healthAdvisory: 'Minimal health impact. Clean air ideal for all outdoor activities and natural room ventilation.',
    sensitiveGroupAdvisory: 'No special precautions required.',
  },
  {
    category: 'Satisfactory',
    min: 51,
    max: 100,
    colorClass: {
      bg: 'bg-lime-500',
      text: 'text-lime-700 dark:text-lime-300',
      border: 'border-lime-300 dark:border-lime-800',
      badgeBg: 'bg-lime-100 text-lime-800 dark:bg-lime-950/60 dark:text-lime-300',
      hex: '#84cc16',
      ring: 'ring-lime-500/20',
      gradient: 'from-lime-50 to-lime-100/50 dark:from-lime-950/20 dark:to-lime-900/10',
    },
    healthAdvisory: 'Minor breathing discomfort may be experienced by unusually sensitive individuals.',
    sensitiveGroupAdvisory: 'Individuals with sensitive airways should watch for mild coughing.',
  },
  {
    category: 'Moderate',
    min: 101,
    max: 200,
    colorClass: {
      bg: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-300 dark:border-amber-800',
      badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
      hex: '#f59e0b',
      ring: 'ring-amber-500/20',
      gradient: 'from-amber-50 to-amber-100/50 dark:from-amber-950/20 dark:to-amber-900/10',
    },
    healthAdvisory: 'Breathing discomfort to individuals with lung diseases (asthma) and heart conditions.',
    sensitiveGroupAdvisory: 'Children and elderly should reduce prolonged vigorous outdoor exertion.',
  },
  {
    category: 'Poor',
    min: 201,
    max: 300,
    colorClass: {
      bg: 'bg-orange-500',
      text: 'text-orange-700 dark:text-orange-300',
      border: 'border-orange-300 dark:border-orange-800',
      badgeBg: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
      hex: '#f97316',
      ring: 'ring-orange-500/20',
      gradient: 'from-orange-50 to-orange-100/50 dark:from-orange-950/20 dark:to-orange-900/10',
    },
    healthAdvisory: 'Breathing discomfort to most people on prolonged exposure. Triggers bronchial symptoms in children.',
    sensitiveGroupAdvisory: 'Vulnerable members should avoid morning and evening outdoor transit.',
  },
  {
    category: 'Very Poor',
    min: 301,
    max: 400,
    colorClass: {
      bg: 'bg-rose-600',
      text: 'text-rose-700 dark:text-rose-300',
      border: 'border-rose-300 dark:border-rose-800',
      badgeBg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
      hex: '#e11d48',
      ring: 'ring-rose-500/20',
      gradient: 'from-rose-50 to-rose-100/50 dark:from-rose-950/20 dark:to-rose-900/10',
    },
    healthAdvisory: 'Respiratory illness on prolonged exposure. Significant aggravation of heart and lung conditions.',
    sensitiveGroupAdvisory: 'Strictly avoid outdoor exercise. Run HEPA air cleaners indoors continuously.',
  },
  {
    category: 'Severe',
    min: 401,
    max: 500,
    colorClass: {
      bg: 'bg-red-950',
      text: 'text-rose-900 dark:text-rose-200',
      border: 'border-red-900 dark:border-red-800',
      badgeBg: 'bg-red-200 text-red-950 dark:bg-red-950 dark:text-rose-200',
      hex: '#450a0a',
      ring: 'ring-red-900/40',
      gradient: 'from-red-100 to-rose-200/50 dark:from-red-950/50 dark:to-zinc-900',
    },
    healthAdvisory: 'Health emergency. Affects healthy people and severely impacts those with existing diseases.',
    sensitiveGroupAdvisory: 'Everyone must remain indoors with sealed windows. Wear sealed N95 respirators if stepping out.',
  },
];

// -------------------------------------------------------------
// US EPA AQI Categories
// -------------------------------------------------------------
export const US_EPA_CATEGORIES: AQICategoryInfo[] = [
  {
    category: 'Good',
    min: 0,
    max: 50,
    colorClass: {
      bg: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-300 dark:border-emerald-800',
      badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      hex: '#10b981',
      ring: 'ring-emerald-500/20',
      gradient: 'from-emerald-50 to-emerald-100/50 dark:from-emerald-950/20 dark:to-emerald-900/10',
    },
    healthAdvisory: 'Air quality is satisfactory and poses little or no risk.',
    sensitiveGroupAdvisory: 'None.',
  },
  {
    category: 'Moderate',
    min: 51,
    max: 100,
    colorClass: {
      bg: 'bg-amber-500',
      text: 'text-amber-700 dark:text-amber-300',
      border: 'border-amber-300 dark:border-amber-800',
      badgeBg: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
      hex: '#f59e0b',
      ring: 'ring-amber-500/20',
      gradient: 'from-amber-50 to-amber-100/50 dark:from-amber-950/20 dark:to-amber-900/10',
    },
    healthAdvisory: 'Acceptable air quality for the general public.',
    sensitiveGroupAdvisory: 'Unusually sensitive people should consider reducing prolonged heavy outdoor exertion.',
  },
  {
    category: 'Unhealthy for Sensitive Groups',
    min: 101,
    max: 150,
    colorClass: {
      bg: 'bg-orange-500',
      text: 'text-orange-700 dark:text-orange-300',
      border: 'border-orange-300 dark:border-orange-800',
      badgeBg: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
      hex: '#f97316',
      ring: 'ring-orange-500/20',
      gradient: 'from-orange-50 to-orange-100/50 dark:from-orange-950/20 dark:to-orange-900/10',
    },
    healthAdvisory: 'General public not likely affected.',
    sensitiveGroupAdvisory: 'People with respiratory or heart disease, children, and older adults should reduce outdoor exertion.',
  },
  {
    category: 'Unhealthy',
    min: 151,
    max: 200,
    colorClass: {
      bg: 'bg-rose-600',
      text: 'text-rose-700 dark:text-rose-300',
      border: 'border-rose-300 dark:border-rose-800',
      badgeBg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
      hex: '#e11d48',
      ring: 'ring-rose-500/20',
      gradient: 'from-rose-50 to-rose-100/50 dark:from-rose-950/20 dark:to-rose-900/10',
    },
    healthAdvisory: 'Everyone may begin to experience health effects.',
    sensitiveGroupAdvisory: 'Sensitive groups should avoid prolonged outdoor exertion; everyone else should limit it.',
  },
  {
    category: 'Very Unhealthy',
    min: 201,
    max: 300,
    colorClass: {
      bg: 'bg-purple-600',
      text: 'text-purple-700 dark:text-purple-300',
      border: 'border-purple-300 dark:border-purple-800',
      badgeBg: 'bg-purple-100 text-purple-800 dark:bg-purple-950/60 dark:text-purple-300',
      hex: '#9333ea',
      ring: 'ring-purple-500/20',
      gradient: 'from-purple-50 to-purple-100/50 dark:from-purple-950/20 dark:to-purple-900/10',
    },
    healthAdvisory: 'Health alert: increased health risk for the entire community.',
    sensitiveGroupAdvisory: 'Sensitive groups should remain indoors and keep activity levels low.',
  },
  {
    category: 'Hazardous',
    min: 301,
    max: 500,
    colorClass: {
      bg: 'bg-red-950',
      text: 'text-rose-900 dark:text-rose-200',
      border: 'border-red-900 dark:border-red-800',
      badgeBg: 'bg-red-200 text-red-950 dark:bg-red-950 dark:text-rose-200',
      hex: '#450a0a',
      ring: 'ring-red-900/40',
      gradient: 'from-red-100 to-rose-200/50 dark:from-red-950/50 dark:to-zinc-900',
    },
    healthAdvisory: 'Emergency health warning: serious aggravation of heart and lung conditions across the population.',
    sensitiveGroupAdvisory: 'Everyone should avoid all outdoor physical activity and wear N95 respirators.',
  },
];

// -------------------------------------------------------------
// European Air Quality Index (EAQI) Categories
// -------------------------------------------------------------
export const EU_EAQI_CATEGORIES: AQICategoryInfo[] = [
  {
    category: 'Very Good',
    min: 0,
    max: 20,
    colorClass: {
      bg: 'bg-cyan-500',
      text: 'text-cyan-700 dark:text-cyan-300',
      border: 'border-cyan-300 dark:border-cyan-800',
      badgeBg: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300',
      hex: '#06b6d4',
      ring: 'ring-cyan-500/20',
      gradient: 'from-cyan-50 to-cyan-100/50 dark:from-cyan-950/20 dark:to-cyan-900/10',
    },
    healthAdvisory: 'Air quality is considered very good. Enjoy normal outdoor activities.',
    sensitiveGroupAdvisory: 'No special measures needed.',
  },
  {
    category: 'Good',
    min: 21,
    max: 40,
    colorClass: {
      bg: 'bg-emerald-500',
      text: 'text-emerald-700 dark:text-emerald-300',
      border: 'border-emerald-300 dark:border-emerald-800',
      badgeBg: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
      hex: '#10b981',
      ring: 'ring-emerald-500/20',
      gradient: 'from-emerald-50 to-emerald-100/50 dark:from-emerald-950/20 dark:to-emerald-900/10',
    },
    healthAdvisory: 'Air quality is satisfactory. Low health risk.',
    sensitiveGroupAdvisory: 'No restrictions needed.',
  },
  {
    category: 'Medium',
    min: 41,
    max: 60,
    colorClass: {
      bg: 'bg-yellow-500',
      text: 'text-yellow-700 dark:text-yellow-300',
      border: 'border-yellow-300 dark:border-yellow-800',
      badgeBg: 'bg-yellow-100 text-yellow-800 dark:bg-yellow-950/60 dark:text-yellow-300',
      hex: '#eab308',
      ring: 'ring-yellow-500/20',
      gradient: 'from-yellow-50 to-yellow-100/50 dark:from-yellow-950/20 dark:to-yellow-900/10',
    },
    healthAdvisory: 'Air quality is acceptable for the general public.',
    sensitiveGroupAdvisory: 'Sensitive individuals should pay attention to respiratory symptoms.',
  },
  {
    category: 'Poor',
    min: 61,
    max: 80,
    colorClass: {
      bg: 'bg-orange-500',
      text: 'text-orange-700 dark:text-orange-300',
      border: 'border-orange-300 dark:border-orange-800',
      badgeBg: 'bg-orange-100 text-orange-800 dark:bg-orange-950/60 dark:text-orange-300',
      hex: '#f97316',
      ring: 'ring-orange-500/20',
      gradient: 'from-orange-50 to-orange-100/50 dark:from-orange-950/20 dark:to-orange-900/10',
    },
    healthAdvisory: 'Air pollution levels may affect sensitive individuals.',
    sensitiveGroupAdvisory: 'Consider reducing intense outdoor exertion if you experience sore throat or cough.',
  },
  {
    category: 'Very Poor',
    min: 81,
    max: 100,
    colorClass: {
      bg: 'bg-rose-600',
      text: 'text-rose-700 dark:text-rose-300',
      border: 'border-rose-300 dark:border-rose-800',
      badgeBg: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
      hex: '#e11d48',
      ring: 'ring-rose-500/20',
      gradient: 'from-rose-50 to-rose-100/50 dark:from-rose-950/20 dark:to-rose-900/10',
    },
    healthAdvisory: 'Negative health effects possible for general population.',
    sensitiveGroupAdvisory: 'Sensitive groups should avoid outdoor exertion.',
  },
  {
    category: 'Extremely Poor',
    min: 101,
    max: 200,
    colorClass: {
      bg: 'bg-purple-800',
      text: 'text-purple-900 dark:text-purple-200',
      border: 'border-purple-800 dark:border-purple-700',
      badgeBg: 'bg-purple-200 text-purple-950 dark:bg-purple-950 dark:text-purple-200',
      hex: '#581c87',
      ring: 'ring-purple-900/40',
      gradient: 'from-purple-100 to-purple-200/50 dark:from-purple-950/50 dark:to-zinc-900',
    },
    healthAdvisory: 'High pollution episode. Everyone may experience health symptoms.',
    sensitiveGroupAdvisory: 'Avoid outdoor exercise and stay indoors.',
  },
];

export interface ClassificationResult {
  scale: AQIScaleId;
  scaleName: string;
  value: number;
  category: string;
  colors: AQICategoryInfo['colorClass'];
  healthAdvisory: string;
  sensitiveGroupAdvisory: string;
  dominantPollutant?: string;
  subIndices?: Record<string, number>;
  isEstimatedOrPartial?: boolean;
  methodologyNote: string;
}

export function classifyByScale(scale: AQIScaleId, aqiValue: number, dominantPollutant?: string): ClassificationResult {
  const safeVal = Math.max(0, Math.round(aqiValue));
  const scaleInfo = AQI_SCALES[scale];

  let categories = US_EPA_CATEGORIES;
  if (scale === 'in_cpcb') categories = CPCB_CATEGORIES;
  else if (scale === 'eu_eaqi') categories = EU_EAQI_CATEGORIES;

  // Find matching band
  let match = categories[categories.length - 1];
  for (const cat of categories) {
    if (safeVal <= cat.max) {
      match = cat;
      break;
    }
  }

  return {
    scale,
    scaleName: scaleInfo.name,
    value: safeVal,
    category: match.category,
    colors: match.colorClass,
    healthAdvisory: match.healthAdvisory,
    sensitiveGroupAdvisory: match.sensitiveGroupAdvisory,
    dominantPollutant,
    methodologyNote: scaleInfo.description,
  };
}

// -------------------------------------------------------------
// Official Indian CPCB NAQI Calculation Engine
// -------------------------------------------------------------
// Sub-index breakpoints per Indian CPCB standard:
// PM2.5 (24h, µg/m³): 0-30(0-50), 31-60(51-100), 61-90(101-200), 91-120(201-300), 121-250(301-400), 250+(401-500)
// PM10 (24h, µg/m³): 0-50(0-50), 51-100(51-100), 101-250(101-200), 251-350(201-300), 351-430(301-400), 430+(401-500)
// NO2 (24h, µg/m³): 0-40(0-50), 41-80(51-100), 81-180(101-200), 181-280(201-300), 281-400(301-400), 400+(401-500)
// O3 (8h, µg/m³): 0-50(0-50), 51-100(51-100), 101-168(101-200), 169-208(201-300), 209-748(301-400), 748+(401-500)
// SO2 (24h, µg/m³): 0-40(0-50), 41-80(51-100), 81-380(101-200), 381-800(201-300), 801-1600(301-400), 1600+(401-500)
// CO (8h, mg/m³): 0-1.0(0-50), 1.1-2.0(51-100), 2.1-10.0(101-200), 10.1-17.0(201-300), 17.1-34.0(301-400), 34.0+(401-500)

interface CpcbBreakpoint {
  cLow: number;
  cHigh: number;
  iLow: number;
  iHigh: number;
}

const CPCB_BREAKPOINTS: Record<string, CpcbBreakpoint[]> = {
  pm25: [
    { cLow: 0, cHigh: 30, iLow: 0, iHigh: 50 },
    { cLow: 31, cHigh: 60, iLow: 51, iHigh: 100 },
    { cLow: 61, cHigh: 90, iLow: 101, iHigh: 200 },
    { cLow: 91, cHigh: 120, iLow: 201, iHigh: 300 },
    { cLow: 121, cHigh: 250, iLow: 301, iHigh: 400 },
    { cLow: 251, cHigh: 500, iLow: 401, iHigh: 500 },
  ],
  pm10: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 250, iLow: 101, iHigh: 200 },
    { cLow: 251, cHigh: 350, iLow: 201, iHigh: 300 },
    { cLow: 351, cHigh: 430, iLow: 301, iHigh: 400 },
    { cLow: 431, cHigh: 600, iLow: 401, iHigh: 500 },
  ],
  no2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 180, iLow: 101, iHigh: 200 },
    { cLow: 181, cHigh: 280, iLow: 201, iHigh: 300 },
    { cLow: 281, cHigh: 400, iLow: 301, iHigh: 400 },
    { cLow: 401, cHigh: 800, iLow: 401, iHigh: 500 },
  ],
  o3: [
    { cLow: 0, cHigh: 50, iLow: 0, iHigh: 50 },
    { cLow: 51, cHigh: 100, iLow: 51, iHigh: 100 },
    { cLow: 101, cHigh: 168, iLow: 101, iHigh: 200 },
    { cLow: 169, cHigh: 208, iLow: 201, iHigh: 300 },
    { cLow: 209, cHigh: 748, iLow: 301, iHigh: 400 },
    { cLow: 749, cHigh: 1000, iLow: 401, iHigh: 500 },
  ],
  so2: [
    { cLow: 0, cHigh: 40, iLow: 0, iHigh: 50 },
    { cLow: 41, cHigh: 80, iLow: 51, iHigh: 100 },
    { cLow: 81, cHigh: 380, iLow: 101, iHigh: 200 },
    { cLow: 381, cHigh: 800, iLow: 201, iHigh: 300 },
    { cLow: 801, cHigh: 1600, iLow: 301, iHigh: 400 },
    { cLow: 1601, cHigh: 2500, iLow: 401, iHigh: 500 },
  ],
  co: [
    { cLow: 0.0, cHigh: 1.0, iLow: 0, iHigh: 50 },
    { cLow: 1.1, cHigh: 2.0, iLow: 51, iHigh: 100 },
    { cLow: 2.1, cHigh: 10.0, iLow: 101, iHigh: 200 },
    { cLow: 10.1, cHigh: 17.0, iLow: 201, iHigh: 300 },
    { cLow: 17.1, cHigh: 34.0, iLow: 301, iHigh: 400 },
    { cLow: 34.1, cHigh: 60.0, iLow: 401, iHigh: 500 },
  ],
};

export function calculateCpcbSubIndex(pollutantCode: string, conc: number): number | null {
  if (conc === null || conc === undefined || isNaN(conc) || conc < 0) return null;
  const bps = CPCB_BREAKPOINTS[pollutantCode.toLowerCase()];
  if (!bps) return null;

  for (const bp of bps) {
    if (conc <= bp.cHigh) {
      const idx = ((bp.iHigh - bp.iLow) / (bp.cHigh - bp.cLow)) * (conc - bp.cLow) + bp.iLow;
      return Math.round(idx);
    }
  }

  // If concentration exceeds the highest breakpoint:
  const lastBp = bps[bps.length - 1];
  return Math.min(Math.round(lastBp.iHigh + (conc - lastBp.cHigh) * 0.5), 800);
}

export interface IndianCpcbCalculationResult {
  overallAqi: number | null;
  dominantPollutant: string | null;
  subIndices: Record<string, number>;
  isCpcbCompliant: boolean;
  nonComplianceReason?: string;
  classification: ClassificationResult | null;
}

/**
 * Calculates Indian CPCB NAQI following official criteria:
 * 1. At least three pollutants must be present.
 * 2. At least one must be PM2.5 or PM10.
 * 3. Overall AQI is the maximum of the calculated sub-indices.
 */
export function calculateIndianCpcbAqi(
  pollutantValues: Record<string, number | null | undefined>
): IndianCpcbCalculationResult {
  const subIndices: Record<string, number> = {};
  let pmPresent = false;

  for (const [code, val] of Object.entries(pollutantValues)) {
    if (val !== null && val !== undefined && !isNaN(val)) {
      const sub = calculateCpcbSubIndex(code, val);
      if (sub !== null) {
        subIndices[code] = sub;
        if (code.toLowerCase() === 'pm25' || code.toLowerCase() === 'pm10') {
          pmPresent = true;
        }
      }
    }
  }

  const validCount = Object.keys(subIndices).length;

  if (validCount < 3) {
    // If fewer than 3 pollutants, cannot declare official CPCB AQI per MoEF guidelines
    // Find highest available for partial guidance
    let maxSub = 0;
    let dominant: string | null = null;
    for (const [code, val] of Object.entries(subIndices)) {
      if (val > maxSub) {
        maxSub = val;
        dominant = code.toUpperCase();
      }
    }

    const partialClassification = dominant ? classifyByScale('in_cpcb', maxSub, dominant) : null;
    if (partialClassification) {
      partialClassification.isEstimatedOrPartial = true;
      partialClassification.methodologyNote =
        'Partial CPCB sub-index: Official CPCB guidelines require at least 3 monitored pollutants. Only ' +
        validCount +
        ' were measured by this station.';
    }

    return {
      overallAqi: maxSub > 0 ? maxSub : null,
      dominantPollutant: dominant,
      subIndices,
      isCpcbCompliant: false,
      nonComplianceReason: `CPCB criteria requires >=3 pollutants (measured: ${validCount}).`,
      classification: partialClassification,
    };
  }

  if (!pmPresent) {
    return {
      overallAqi: null,
      dominantPollutant: null,
      subIndices,
      isCpcbCompliant: false,
      nonComplianceReason: 'CPCB criteria requires at least one particulate measurement (PM2.5 or PM10).',
      classification: null,
    };
  }

  // Find dominant pollutant (maximum sub-index)
  let maxAqi = 0;
  let dominantPollutant = 'PM2.5';

  for (const [code, idx] of Object.entries(subIndices)) {
    if (idx > maxAqi) {
      maxAqi = idx;
      dominantPollutant = code.toUpperCase();
    }
  }

  const classification = classifyByScale('in_cpcb', maxAqi, dominantPollutant);
  classification.subIndices = subIndices;

  return {
    overallAqi: maxAqi,
    dominantPollutant,
    subIndices,
    isCpcbCompliant: true,
    classification,
  };
}

// -------------------------------------------------------------
// Formatting & Freshness Utilities
// -------------------------------------------------------------
export function formatPollutantDisplay(
  value: number | null | undefined,
  unit: string
): { displayValue: string; isUnavailable: boolean } {
  if (value === null || value === undefined || isNaN(value)) {
    return { displayValue: 'N/A (Sensor Offline)', isUnavailable: true };
  }
  return { displayValue: `${Math.round(value * 10) / 10} ${unit}`, isUnavailable: false };
}

export function getDataFreshness(timestampIso: string): {
  isStale: boolean;
  minutesOld: number;
  label: string;
} {
  const timeMs = new Date(timestampIso).getTime();
  if (isNaN(timeMs)) {
    return { isStale: true, minutesOld: 999, label: 'Unknown observation time' };
  }

  const diffMs = Date.now() - timeMs;
  const minutesOld = Math.max(0, Math.round(diffMs / 60000));

  if (minutesOld < 60) {
    return {
      isStale: false,
      minutesOld,
      label: `Observed ${minutesOld}m ago (Live)`,
    };
  }

  const hoursOld = Math.round((minutesOld / 60) * 10) / 10;
  const isStale = minutesOld > 120; // older than 2 hours is stale

  return {
    isStale,
    minutesOld,
    label: isStale ? `Stale Telemetry (${hoursOld}h old)` : `Observed ${hoursOld}h ago`,
  };
}

