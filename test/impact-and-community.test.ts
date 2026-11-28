import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateActionImpact,
  VERIFIED_EMISSION_FACTORS,
  simulateCommuteImpact,
  COMMUTE_SIMULATOR_MODES,
} from '../src/lib/services/impactService.ts';
import {
  joinInitiative,
  leaveInitiative,
  createCommunityInitiative,
  recordInitiativeActivity,
  SEED_COMMUNITY_INITIATIVES,
} from '../src/lib/services/communityService.ts';
import type { UserActionRecord } from '../src/lib/types.ts';

describe('Deterministic Impact Calculation Engine', () => {
  it('correctly calculates avoided emissions when switching from solo car to electric metro', () => {
    const action: UserActionRecord = {
      id: 'act-test-1',
      userId: 'test-user',
      actionType: 'commute',
      category: 'public_transport',
      timestamp: new Date().toISOString(),
      details: {
        baselineMode: 'car_solo', // 171.0 g/km
        chosenMode: 'metro_train', // 35.1 g/km -> diff = 135.9 g/km
        distanceKm: 15,
      },
    };

    const result = calculateActionImpact(action);

    // 135.9 * 15 = 2038.5 g CO2e = ~2.04 kg CO2e
    assert.equal(result.calculation.estimationMethod, 'reference_factor');
    assert.ok(result.calculation.estimatedEmissionAvoidedGrams !== undefined);
    assert.ok(result.calculation.estimatedEmissionAvoidedGrams > 2000);
    assert.ok(result.calculation.estimatedEmissionAvoidedGrams < 2050);

    assert.equal(result.breakdown.isMeasuredVsEstimated, 'CALCULATED_ESTIMATE');
    assert.ok(result.breakdown.referenceSource.includes('DEFRA') || result.breakdown.referenceSource.includes('DESNZ'));
    assert.ok(result.breakdown.calculationFormula.includes('171'));
    assert.ok(result.breakdown.scopeAndLimitations.includes('does NOT represent a direct measurement of ambient city AQI'));
  });

  it('correctly calculates avoided emissions for zero-emission active transport (bicycle)', () => {
    const action: UserActionRecord = {
      id: 'act-test-bike',
      userId: 'test-user',
      actionType: 'commute',
      category: 'active_travel',
      timestamp: new Date().toISOString(),
      details: {
        baselineMode: 'car_solo',
        chosenMode: 'bicycle',
        distanceKm: 8,
      },
    };

    const result = calculateActionImpact(action);

    // 171.0 * 8 = 1368 g CO2e = ~1.37 kg
    assert.equal(result.calculation.estimatedEmissionAvoidedGrams, 1368);
    assert.equal(result.breakdown.estimatedEmissionAvoidedKg, 1.37);
  });

  it('handles missing distance or unknown modes honestly without fabricating numbers', () => {
    const missingDistanceAction: UserActionRecord = {
      id: 'act-test-missing',
      userId: 'test-user',
      actionType: 'commute',
      category: 'transit_switch',
      timestamp: new Date().toISOString(),
      details: {
        chosenMode: 'bus',
        // distanceKm omitted!
      },
    };

    const result = calculateActionImpact(missingDistanceAction);

    assert.equal(result.calculation.estimationMethod, 'none');
    assert.equal(result.calculation.estimatedEmissionAvoidedGrams, undefined);
    assert.equal(result.breakdown.isMeasuredVsEstimated, 'UNQUANTIFIED_ACTIVITY');
    assert.ok(result.breakdown.calculationFormula.includes('N/A'));
  });

  it('handles indoor ventilation and non-quantifiable behavioral actions with integrity', () => {
    const indoorAction: UserActionRecord = {
      id: 'act-indoor',
      userId: 'test-user',
      actionType: 'indoor',
      category: 'micro_ventilation_window',
      timestamp: new Date().toISOString(),
      details: {
        windowTime: '13:00 - 13:15',
        co2LoweredPpm: 350,
      },
    };

    const result = calculateActionImpact(indoorAction);

    assert.equal(result.calculation.estimationMethod, 'none');
    assert.equal(result.calculation.estimatedEmissionAvoidedGrams, undefined);
    assert.equal(result.breakdown.estimatedEmissionAvoidedGrams, null);
    assert.ok(result.breakdown.scopeAndLimitations.includes('cannot be honestly converted into grams'));
  });
});

describe('Community Intelligence Service', () => {
  it('loads pre-configured verified community initiatives with accurate attributes', () => {
    assert.ok(SEED_COMMUNITY_INITIATIVES.length >= 4);
    const first = SEED_COMMUNITY_INITIATIVES[0];
    assert.ok(first.name.length > 5);
    assert.ok(first.isVerified);
    assert.ok(first.participantCount > 0);
  });

  it('validates user-created initiatives and prevents invalid inputs', () => {
    const invalidShortName = createCommunityInitiative({
      name: 'Hi',
      description: 'Too short',
      locationArea: 'Nowhere',
      category: 'clean_air',
      organizerName: 'Tester',
    });

    assert.equal(invalidShortName.success, false);
    assert.ok(invalidShortName.error?.includes('5 characters'));

    const validInit = createCommunityInitiative({
      name: 'North Delhi Community Stubble Watch & Alert Group',
      description: 'Neighborhood observers monitoring localized agricultural and biomass open-waste burning to report directly to municipal enforcement teams.',
      locationArea: 'North Delhi & Alipur Border',
      category: 'clean_air',
      organizerName: 'Citizen Science Network',
    });

    assert.equal(validInit.success, true);
    assert.ok(validInit.initiative?.id);
    assert.equal(validInit.initiative?.isVerified, false, 'Community submissions start as unverified citizen proposals');
  });

  it('records initiative participation action cleanly', () => {
    const actResult = recordInitiativeActivity('comm-init-1', 'Cleaned laser lens on community PM2.5 sensor station');
    assert.equal(actResult.success, true);
    assert.equal(actResult.activity.initiativeId, 'comm-init-1');
    assert.ok(actResult.activity.action.includes('Cleaned laser lens'));
  });
});

describe('Commute Carbon Footprint & Financial Savings Simulator', () => {
  it('computes monthly emissions avoided and financial savings accurately', () => {
    // 10 km one-way = 20 km/day * 20 days = 400 km/month
    // petrol_car (171.0 g/km) -> 68.4 kg CO2e; metro_train (35.1 g/km) -> 14.04 kg CO2e; saved = 54.36 kg
    const result = simulateCommuteImpact({
      oneWayDistanceKm: 10,
      travelDaysPerMonth: 20,
      currentMode: 'petrol_car',
      alternativeMode: 'metro_train',
      currentEfficiencyKmPerUnit: 20,
      currentUnitPriceInr: 100,
      alternativeUnitPriceInr: 3,
      period: 'monthly',
    });

    assert.equal(result.valid, true);
    assert.equal(result.totalPeriodDistanceKm, 400);
    assert.equal(result.currentEmissionsKg, 68.4);
    assert.equal(result.alternativeEmissionsKg, 14.04);
    assert.equal(result.emissionsSavedKg, 54.36);
    assert.equal(result.currentCostInr, 2000);
    assert.equal(result.alternativeCostInr, 1200);
    assert.equal(result.costSavedInr, 800);
    assert.ok(result.methodologyNote.includes('tailpipe_only'));
    assert.ok(result.methodologyNote.includes('well_to_wheel'));
  });

  it('scales annual projections by 12 months accurately', () => {
    const monthly = simulateCommuteImpact({
      oneWayDistanceKm: 5,
      travelDaysPerMonth: 22,
      currentMode: 'petrol_two_wheeler',
      alternativeMode: 'bicycle',
      period: 'monthly',
    });
    const annual = simulateCommuteImpact({
      oneWayDistanceKm: 5,
      travelDaysPerMonth: 22,
      currentMode: 'petrol_two_wheeler',
      alternativeMode: 'bicycle',
      period: 'annual',
    });

    assert.equal(monthly.valid, true);
    assert.equal(annual.valid, true);
    assert.equal(annual.totalPeriodDistanceKm, monthly.totalPeriodDistanceKm * 12);
    assert.equal(annual.alternativeEmissionsKg, 0);
    assert.equal(annual.alternativeCostInr, 0);
    assert.ok(
      Math.abs((annual.emissionsSavedKg ?? 0) - (monthly.emissionsSavedKg ?? 0) * 12) <= 0.1
    );
  });

  it('rejects zero or invalid distance/days cleanly without fabricating numbers', () => {
    const zeroDist = simulateCommuteImpact({
      oneWayDistanceKm: 0,
      travelDaysPerMonth: 22,
      currentMode: 'petrol_car',
      alternativeMode: 'walk',
      period: 'monthly',
    });

    assert.equal(zeroDist.valid, false);
    assert.equal(zeroDist.emissionsSavedKg, null);
    assert.ok(zeroDist.unavailableReason?.includes('> 0'));
  });

  it('documents emission boundaries for every commute mode', () => {
    const modes = Object.values(COMMUTE_SIMULATOR_MODES);
    assert.ok(modes.length >= 10);
    for (const mode of modes) {
      assert.ok(mode.boundaryNote.length > 10);
      assert.ok(mode.factorSource.length > 5);
    }
  });
});
