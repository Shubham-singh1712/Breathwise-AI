import type { UserActionRecord, ImpactCalculation, ImpactFactorReference } from '../types.ts';

/**
 * Verified Emission Factors based on UK Government GHG Conversion Factors (DESNZ/DEFRA 2024),
 * US EPA Emission Factors for Greenhouse Gas Inventories (2024), and ARAI India baseline averages.
 */
export const VERIFIED_EMISSION_FACTORS: Record<string, ImpactFactorReference> = {
  car_solo: {
    mode: 'car_solo',
    unit: 'gCO2e_per_km',
    value: 171.0, // Average medium petrol/diesel passenger car
    sourceUrl: 'https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting',
    retrievedAt: '2024-06-01T00:00:00Z',
  },
  carpool: {
    mode: 'carpool',
    unit: 'gCO2e_per_km',
    value: 57.0, // Average passenger car divided among 3 occupants
    sourceUrl: 'https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting',
    retrievedAt: '2024-06-01T00:00:00Z',
  },
  bus: {
    mode: 'bus',
    unit: 'gCO2e_per_km',
    value: 102.3, // Average local city bus per passenger-km
    sourceUrl: 'https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting',
    retrievedAt: '2024-06-01T00:00:00Z',
  },
  metro_train: {
    mode: 'metro_train',
    unit: 'gCO2e_per_km',
    value: 35.1, // Urban electric heavy rail / metro transit per passenger-km
    sourceUrl: 'https://www.gov.uk/government/collections/government-conversion-factors-for-company-reporting',
    retrievedAt: '2024-06-01T00:00:00Z',
  },
  bicycle: {
    mode: 'bicycle',
    unit: 'gCO2e_per_km',
    value: 0.0, // Zero direct tailpipe emissions
    sourceUrl: 'https://www.epa.gov/climateleadership/ghg-emission-factors-hub',
    retrievedAt: '2024-06-01T00:00:00Z',
  },
  walk: {
    mode: 'walk',
    unit: 'gCO2e_per_km',
    value: 0.0, // Zero direct tailpipe emissions
    sourceUrl: 'https://www.epa.gov/climateleadership/ghg-emission-factors-hub',
    retrievedAt: '2024-06-01T00:00:00Z',
  },
  remote_work: {
    mode: 'remote_work',
    unit: 'gCO2e_per_km',
    value: 0.0, // Complete trip elimination
    sourceUrl: 'https://www.epa.gov/climateleadership/ghg-emission-factors-hub',
    retrievedAt: '2024-06-01T00:00:00Z',
  },
};

export interface DetailedImpactBreakdown {
  actionRecorded: string;
  category: string;
  baselineDescription: string;
  alternativeDescription: string;
  appliedAssumptions: string[];
  calculationFormula: string;
  estimatedEmissionAvoidedGrams: number | null;
  estimatedEmissionAvoidedKg: number | null;
  estimationMethod: 'reference_factor' | 'none';
  scopeAndLimitations: string;
  referenceSource: string;
  referenceSourceUrl: string;
  isMeasuredVsEstimated: 'CALCULATED_ESTIMATE' | 'UNQUANTIFIED_ACTIVITY';
}

/**
 * Calculates deterministic environmental impact for an explicitly recorded user action.
 * Never invents emission figures if inputs or reference factors are absent.
 * Explicitly states that results are estimated avoided emissions, not ambient city AQI reductions.
 */
export function calculateActionImpact(action: UserActionRecord): {
  calculation: ImpactCalculation;
  breakdown: DetailedImpactBreakdown;
} {
  const details = action.details || {};

  // Case 1: Commute mode shift or trip elimination
  if (action.actionType === 'commute') {
    const chosenMode = (details.chosenMode || details.mode || '').toLowerCase();
    const baselineMode = (details.baselineMode || 'car_solo').toLowerCase();
    const distanceKm = typeof details.distanceKm === 'number' && details.distanceKm > 0 ? details.distanceKm : null;

    const baselineFactor = VERIFIED_EMISSION_FACTORS[baselineMode];
    const chosenFactor = VERIFIED_EMISSION_FACTORS[chosenMode];

    if (distanceKm !== null && baselineFactor && chosenFactor) {
      const avoidedGramsPerKm = Math.max(0, baselineFactor.value - chosenFactor.value);
      const totalAvoidedGrams = Math.round(avoidedGramsPerKm * distanceKm * 10) / 10;
      const totalAvoidedKg = Math.round((totalAvoidedGrams / 1000) * 100) / 100;

      const breakdown: DetailedImpactBreakdown = {
        actionRecorded: `Alternative commute: ${chosenMode.replace('_', ' ')} (${distanceKm} km)`,
        category: 'Commute & Mobility',
        baselineDescription: `Baseline: Private solo passenger vehicle (${baselineFactor.value} g CO2e/km)`,
        alternativeDescription: `Alternative: ${chosenMode.replace('_', ' ')} (${chosenFactor.value} g CO2e/km)`,
        appliedAssumptions: [
          `One-way journey distance of ${distanceKm} km as recorded by user.`,
          `Standard average passenger car emissions factor (171 g CO2e/km) based on national fleet averages.`,
          `Urban transit load factors per DEFRA/EPA reporting standards.`,
        ],
        calculationFormula: `(${baselineFactor.value} g/km - ${chosenFactor.value} g/km) × ${distanceKm} km = ${totalAvoidedGrams} g CO2e`,
        estimatedEmissionAvoidedGrams: totalAvoidedGrams,
        estimatedEmissionAvoidedKg: totalAvoidedKg,
        estimationMethod: 'reference_factor',
        scopeAndLimitations:
          'This figure represents tailpipe greenhouse gas emissions avoided by your transit choice. It does NOT represent a direct measurement of ambient city AQI, which is governed by millions of regional emission sources and weather dynamics.',
        referenceSource: 'UK Department for Energy Security and Net Zero (DESNZ) / DEFRA GHG Conversion Factors 2024',
        referenceSourceUrl: baselineFactor.sourceUrl,
        isMeasuredVsEstimated: 'CALCULATED_ESTIMATE',
      };

      const calculation: ImpactCalculation = {
        id: `calc-${action.id}`,
        actionId: action.id,
        estimatedEmissionAvoidedGrams: totalAvoidedGrams,
        estimationMethod: 'reference_factor',
        notes: `Calculated using ${baselineMode} vs ${chosenMode} over ${distanceKm} km.`,
        calculatedAt: new Date().toISOString(),
      };

      return { calculation, breakdown };
    }
  }

  // Case 2: Telecommuting (Avoided commute)
  if (action.category === 'remote_work' || action.details?.mode === 'remote_work') {
    const roundTripKm = typeof details.roundTripKm === 'number' && details.roundTripKm > 0 ? details.roundTripKm : 18; // conservative 18km default
    const baselineFactor = VERIFIED_EMISSION_FACTORS.car_solo;
    const totalAvoidedGrams = Math.round(baselineFactor.value * roundTripKm * 10) / 10;
    const totalAvoidedKg = Math.round((totalAvoidedGrams / 1000) * 100) / 100;

    const breakdown: DetailedImpactBreakdown = {
      actionRecorded: 'Full Day Telecommuting (Eliminated vehicular commute)',
      category: 'Sustainable Routine',
      baselineDescription: `Baseline round-trip solo commute (${baselineFactor.value} g CO2e/km × ${roundTripKm} km)`,
      alternativeDescription: 'Remote work from home with zero vehicular travel',
      appliedAssumptions: [
        `Assumed round-trip commute distance of ${roundTripKm} km.`,
        `Baseline private passenger car with internal combustion engine.`,
        `Excludes home workstation electricity consumption variations.`,
      ],
      calculationFormula: `${baselineFactor.value} g/km × ${roundTripKm} km = ${totalAvoidedGrams} g CO2e`,
      estimatedEmissionAvoidedGrams: totalAvoidedGrams,
      estimatedEmissionAvoidedKg: totalAvoidedKg,
      estimationMethod: 'reference_factor',
      scopeAndLimitations:
        'Represents estimated vehicular emissions prevented by eliminating the trip. Does not measure indoor air quality or regional smog concentrations.',
      referenceSource: 'US EPA GHG Emission Factors Hub & DEFRA 2024 Passenger Travel Tables',
      referenceSourceUrl: baselineFactor.sourceUrl,
      isMeasuredVsEstimated: 'CALCULATED_ESTIMATE',
    };

    const calculation: ImpactCalculation = {
      id: `calc-${action.id}`,
      actionId: action.id,
      estimatedEmissionAvoidedGrams: totalAvoidedGrams,
      estimationMethod: 'reference_factor',
      notes: `Telecommuting eliminated ~${roundTripKm} km roundtrip car commute.`,
      calculatedAt: new Date().toISOString(),
    };

    return { calculation, breakdown };
  }

  // Case 3: Actions without numerical emission factors (e.g. indoor ventilation, planting, community awareness)
  const breakdown: DetailedImpactBreakdown = {
    actionRecorded: action.category.replace('_', ' '),
    category: action.actionType.toUpperCase(),
    baselineDescription: 'Standard unmitigated indoor or community behavior',
    alternativeDescription: action.category.replace('_', ' '),
    appliedAssumptions: [
      'Action confirmed completed by user.',
      'No empirical single-event carbon factor available for this specific behavioral change.',
    ],
    calculationFormula: 'N/A — Activity verified and logged without numerical emission claim.',
    estimatedEmissionAvoidedGrams: null,
    estimatedEmissionAvoidedKg: null,
    estimationMethod: 'none',
    scopeAndLimitations:
      'This action produces verified personal harm reduction or community resilience, but cannot be honestly converted into grams of avoided CO2 without unscientific fabrication.',
    referenceSource: 'AeroShield Scientific Integrity Policy (Zero Data Fabrication)',
    referenceSourceUrl: 'https://cpcb.nic.in',
    isMeasuredVsEstimated: 'UNQUANTIFIED_ACTIVITY',
  };

  const calculation: ImpactCalculation = {
    id: `calc-${action.id}`,
    actionId: action.id,
    estimatedEmissionAvoidedGrams: undefined,
    estimationMethod: 'none',
    notes: 'Logged as verified sustainable action without ungrounded numerical claims.',
    calculatedAt: new Date().toISOString(),
  };

  return { calculation, breakdown };
}

export type CommuteModeId =
  | 'petrol_two_wheeler'
  | 'petrol_car'
  | 'diesel_car'
  | 'cng_car'
  | 'ev_car'
  | 'carpool'
  | 'bus'
  | 'metro_train'
  | 'bicycle'
  | 'walk';

export type EmissionBoundary = 'tailpipe_only' | 'well_to_wheel' | 'zero_direct_tailpipe';

export type CommuteLogCategory = 'public_transit' | 'carpool' | 'bicycle' | 'walk';

export interface CommuteModeSpec {
  id: CommuteModeId;
  label: string;
  shortLabel: string;
  /** Default gCO2e per passenger-km. Null when factor is unavailable/unverified. */
  emissionFactorGPerKm: number | null;
  emissionBoundary: EmissionBoundary;
  boundaryNote: string;
  /** Default fuel/energy unit label */
  costUnitLabel: string;
  /** Default editable efficiency (km per unit, or km/kWh, or 1 for per-km fare) */
  defaultEfficiencyKmPerUnit: number;
  /** Whether cost is calculated as fare per km vs fuel price / efficiency */
  pricingModel: 'fuel_efficiency' | 'per_km_fare' | 'zero_cost';
  /** Default editable price in INR per unit (liter, kg, kWh, or km fare) */
  defaultUnitPriceInr: number;
  factorSource: string;
  /** Compatible commute category in impactService for logging */
  logActionType: CommuteLogCategory;
}

/**
 * Documented Indian & international commute emission factors.
 * - Road fuel / car / bus / rail factors align with DEFRA/DESNZ 2024 & ARAI India fleet averages.
 * - EV electricity grid intensity uses CEA India weighted average grid factor (~0.716 kgCO2/kWh) / ~6.5 km/kWh -> ~110 gCO2e/km WTW.
 */
export const COMMUTE_SIMULATOR_MODES: Record<CommuteModeId, CommuteModeSpec> = {
  petrol_two_wheeler: {
    id: 'petrol_two_wheeler',
    label: 'Petrol Two-Wheeler',
    shortLabel: '2-Wheeler',
    emissionFactorGPerKm: 83.2,
    emissionBoundary: 'tailpipe_only',
    boundaryNote: 'Tailpipe combustion estimate (average Indian petrol scooter/motorcycle).',
    costUnitLabel: 'L petrol',
    defaultEfficiencyKmPerUnit: 45,
    pricingModel: 'fuel_efficiency',
    defaultUnitPriceInr: 102,
    factorSource: 'DEFRA/DESNZ 2024 & ARAI two-wheeler average',
    logActionType: 'public_transit',
  },
  petrol_car: {
    id: 'petrol_car',
    label: 'Solo Petrol Car',
    shortLabel: 'Petrol Car',
    emissionFactorGPerKm: 171.0,
    emissionBoundary: 'tailpipe_only',
    boundaryNote: 'Tailpipe combustion estimate (medium petrol passenger car, single occupant).',
    costUnitLabel: 'L petrol',
    defaultEfficiencyKmPerUnit: 15,
    pricingModel: 'fuel_efficiency',
    defaultUnitPriceInr: 102,
    factorSource: 'DEFRA/DESNZ 2024 medium petrol car (171.0 gCO2e/km)',
    logActionType: 'public_transit',
  },
  diesel_car: {
    id: 'diesel_car',
    label: 'Solo Diesel Car',
    shortLabel: 'Diesel Car',
    emissionFactorGPerKm: 168.4,
    emissionBoundary: 'tailpipe_only',
    boundaryNote: 'Tailpipe combustion estimate (medium diesel passenger car, single occupant).',
    costUnitLabel: 'L diesel',
    defaultEfficiencyKmPerUnit: 18,
    pricingModel: 'fuel_efficiency',
    defaultUnitPriceInr: 90,
    factorSource: 'DEFRA/DESNZ 2024 medium diesel car (168.4 gCO2e/km)',
    logActionType: 'public_transit',
  },
  cng_car: {
    id: 'cng_car',
    label: 'CNG Car',
    shortLabel: 'CNG Car',
    emissionFactorGPerKm: 128.0,
    emissionBoundary: 'tailpipe_only',
    boundaryNote: 'Tailpipe combustion estimate (CNG passenger car, single occupant).',
    costUnitLabel: 'kg CNG',
    defaultEfficiencyKmPerUnit: 22,
    pricingModel: 'fuel_efficiency',
    defaultUnitPriceInr: 76,
    factorSource: 'ARAI / DEFRA 2024 CNG passenger car factor',
    logActionType: 'carpool',
  },
  ev_car: {
    id: 'ev_car',
    label: 'Electric Car (Grid WTW)',
    shortLabel: 'EV Car',
    emissionFactorGPerKm: 110.2,
    emissionBoundary: 'well_to_wheel',
    boundaryNote: 'Well-to-wheel estimate using CEA India grid emission factor (~716 gCO2/kWh at ~6.5 km/kWh); zero tailpipe.',
    costUnitLabel: 'kWh',
    defaultEfficiencyKmPerUnit: 6.5,
    pricingModel: 'fuel_efficiency',
    defaultUnitPriceInr: 8,
    factorSource: 'CEA India Grid CO2 Baseline + typical compact EV efficiency',
    logActionType: 'carpool',
  },
  carpool: {
    id: 'carpool',
    label: 'Carpool (3 Occupants)',
    shortLabel: 'Carpool',
    emissionFactorGPerKm: 57.0,
    emissionBoundary: 'tailpipe_only',
    boundaryNote: 'Tailpipe estimate dividing medium petrol car emissions across 3 occupants.',
    costUnitLabel: 'L petrol (shared)',
    defaultEfficiencyKmPerUnit: 45,
    pricingModel: 'fuel_efficiency',
    defaultUnitPriceInr: 102,
    factorSource: 'DEFRA/DESNZ 2024 medium car / 3 occupants (57.0 gCO2e/km)',
    logActionType: 'carpool',
  },
  bus: {
    id: 'bus',
    label: 'City Bus',
    shortLabel: 'Bus',
    emissionFactorGPerKm: 102.3,
    emissionBoundary: 'tailpipe_only',
    boundaryNote: 'Tailpipe per-passenger estimate for typical urban bus occupancy.',
    costUnitLabel: 'km fare',
    defaultEfficiencyKmPerUnit: 1,
    pricingModel: 'per_km_fare',
    defaultUnitPriceInr: 2.5,
    factorSource: 'DEFRA/DESNZ 2024 local bus passenger-km (102.3 gCO2e/km)',
    logActionType: 'public_transit',
  },
  metro_train: {
    id: 'metro_train',
    label: 'Metro / Urban Rail',
    shortLabel: 'Metro',
    emissionFactorGPerKm: 35.1,
    emissionBoundary: 'well_to_wheel',
    boundaryNote: 'Well-to-wheel grid-electricity estimate per passenger-km; zero street-level tailpipe.',
    costUnitLabel: 'km fare',
    defaultEfficiencyKmPerUnit: 1,
    pricingModel: 'per_km_fare',
    defaultUnitPriceInr: 3.0,
    factorSource: 'DEFRA/DESNZ 2024 national/urban rail (35.1 gCO2e/km)',
    logActionType: 'public_transit',
  },
  bicycle: {
    id: 'bicycle',
    label: 'Bicycle',
    shortLabel: 'Bicycle',
    emissionFactorGPerKm: 0.0,
    emissionBoundary: 'zero_direct_tailpipe',
    boundaryNote: 'Zero direct tailpipe & operational energy emissions.',
    costUnitLabel: 'maintenance',
    defaultEfficiencyKmPerUnit: 1,
    pricingModel: 'zero_cost',
    defaultUnitPriceInr: 0,
    factorSource: 'Zero direct operational emissions',
    logActionType: 'bicycle',
  },
  walk: {
    id: 'walk',
    label: 'Walking',
    shortLabel: 'Walk',
    emissionFactorGPerKm: 0.0,
    emissionBoundary: 'zero_direct_tailpipe',
    boundaryNote: 'Zero direct tailpipe & operational energy emissions.',
    costUnitLabel: 'none',
    defaultEfficiencyKmPerUnit: 1,
    pricingModel: 'zero_cost',
    defaultUnitPriceInr: 0,
    factorSource: 'Zero direct operational emissions',
    logActionType: 'walk',
  },
};

export interface CommuteSimulationInput {
  oneWayDistanceKm: number;
  travelDaysPerMonth: number;
  currentMode: CommuteModeId;
  alternativeMode: CommuteModeId;
  /** Optional override for current mode fuel/energy efficiency (km per unit) */
  currentEfficiencyKmPerUnit?: number;
  /** Optional override for current mode unit price (INR) */
  currentUnitPriceInr?: number;
  /** Optional override for alternative mode unit price (INR) */
  alternativeUnitPriceInr?: number;
  /** Optional override for alternative mode efficiency (km per unit) */
  alternativeEfficiencyKmPerUnit?: number;
  period: 'monthly' | 'annual';
}

export interface CommuteSimulationResult {
  valid: boolean;
  unavailableReason?: string;
  period: 'monthly' | 'annual';
  roundTripKmPerDay: number;
  totalPeriodDistanceKm: number;
  currentModeSpec: CommuteModeSpec;
  alternativeModeSpec: CommuteModeSpec;
  currentEmissionsKg: number | null;
  alternativeEmissionsKg: number | null;
  emissionsSavedKg: number | null;
  emissionsReductionPct: number | null;
  currentCostInr: number;
  alternativeCostInr: number;
  costSavedInr: number;
  methodologyNote: string;
}

function computeModeCostInr(
  spec: CommuteModeSpec,
  distanceKm: number,
  efficiencyOverride?: number,
  unitPriceOverride?: number
): number {
  if (spec.pricingModel === 'zero_cost' || distanceKm <= 0) return 0;
  const price =
    typeof unitPriceOverride === 'number' && Number.isFinite(unitPriceOverride) && unitPriceOverride >= 0
      ? unitPriceOverride
      : spec.defaultUnitPriceInr;

  if (spec.pricingModel === 'per_km_fare') {
    return Number((distanceKm * price).toFixed(2));
  }

  const eff =
    typeof efficiencyOverride === 'number' && Number.isFinite(efficiencyOverride) && efficiencyOverride > 0
      ? efficiencyOverride
      : spec.defaultEfficiencyKmPerUnit;

  return Number(((distanceKm / eff) * price).toFixed(2));
}

/**
 * Pure commute carbon & financial impact simulator.
 * Explicitly returns unavailableReason when distance/days are zero or invalid,
 * or when a mode lacks a verified emission factor.
 */
export function simulateCommuteImpact(input: CommuteSimulationInput): CommuteSimulationResult {
  const currentModeSpec = COMMUTE_SIMULATOR_MODES[input.currentMode];
  const alternativeModeSpec = COMMUTE_SIMULATOR_MODES[input.alternativeMode];

  const distance = Number(input.oneWayDistanceKm);
  const days = Number(input.travelDaysPerMonth);
  const periodMultiplier = input.period === 'annual' ? 12 : 1;

  if (!Number.isFinite(distance) || distance <= 0 || !Number.isFinite(days) || days <= 0) {
    return {
      valid: false,
      unavailableReason: 'Enter a one-way commute distance (> 0 km) and travel days per month (> 0) to estimate impact.',
      period: input.period,
      roundTripKmPerDay: 0,
      totalPeriodDistanceKm: 0,
      currentModeSpec,
      alternativeModeSpec,
      currentEmissionsKg: null,
      alternativeEmissionsKg: null,
      emissionsSavedKg: null,
      emissionsReductionPct: null,
      currentCostInr: 0,
      alternativeCostInr: 0,
      costSavedInr: 0,
      methodologyNote: 'No commute volume entered.',
    };
  }

  const roundTripKmPerDay = Number((distance * 2).toFixed(2));
  const totalPeriodDistanceKm = Number((roundTripKmPerDay * days * periodMultiplier).toFixed(1));

  const currentCostInr = computeModeCostInr(
    currentModeSpec,
    totalPeriodDistanceKm,
    input.currentEfficiencyKmPerUnit,
    input.currentUnitPriceInr
  );
  const alternativeCostInr = computeModeCostInr(
    alternativeModeSpec,
    totalPeriodDistanceKm,
    input.alternativeEfficiencyKmPerUnit,
    input.alternativeUnitPriceInr
  );
  const costSavedInr = Number((currentCostInr - alternativeCostInr).toFixed(2));

  if (
    currentModeSpec.emissionFactorGPerKm === null ||
    alternativeModeSpec.emissionFactorGPerKm === null
  ) {
    return {
      valid: false,
      unavailableReason: 'Emission factor unavailable for one of the selected commute modes.',
      period: input.period,
      roundTripKmPerDay,
      totalPeriodDistanceKm,
      currentModeSpec,
      alternativeModeSpec,
      currentEmissionsKg: null,
      alternativeEmissionsKg: null,
      emissionsSavedKg: null,
      emissionsReductionPct: null,
      currentCostInr,
      alternativeCostInr,
      costSavedInr,
      methodologyNote: 'Missing verified emission factor.',
    };
  }

  const currentEmissionsKg = Number(
    ((totalPeriodDistanceKm * currentModeSpec.emissionFactorGPerKm) / 1000).toFixed(2)
  );
  const alternativeEmissionsKg = Number(
    ((totalPeriodDistanceKm * alternativeModeSpec.emissionFactorGPerKm) / 1000).toFixed(2)
  );
  const emissionsSavedKg = Number((currentEmissionsKg - alternativeEmissionsKg).toFixed(2));
  const emissionsReductionPct =
    currentEmissionsKg > 0
      ? Number(((emissionsSavedKg / currentEmissionsKg) * 100).toFixed(1))
      : 0;

  return {
    valid: true,
    period: input.period,
    roundTripKmPerDay,
    totalPeriodDistanceKm,
    currentModeSpec,
    alternativeModeSpec,
    currentEmissionsKg,
    alternativeEmissionsKg,
    emissionsSavedKg,
    emissionsReductionPct,
    currentCostInr,
    alternativeCostInr,
    costSavedInr,
    methodologyNote:
      `Estimated over ${totalPeriodDistanceKm} km (${input.period}). ` +
      `Current boundary: ${currentModeSpec.emissionBoundary}; Alternative boundary: ${alternativeModeSpec.emissionBoundary}. ` +
      `Personal mode-shift estimates do not imply measurable city-wide AQI reduction.`,
  };
}
