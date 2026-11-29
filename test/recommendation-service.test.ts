import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { generateRecommendations } from '../src/lib/services/recommendationService.ts';
import type { AirQualityData, UserProfile } from '../src/lib/types.ts';

const mockAQIData: AirQualityData = {
  locationName: 'Test City',
  country: 'Testland',
  coordinates: { lat: 28.6, lng: 77.2 },
  observationTimestamp: '2025-01-01T00:00:00Z',
  timestamp: '2025-01-01T00:00:00Z',
  freshness: { isStale: false, minutesOld: 5, label: '5 min ago' },
  activeScale: 'us_epa',
  aqi: 160,
  severity: 'Unhealthy',
  dominantPollutant: 'pm25',
  summary: 'Unhealthy air test',
  scales: {
    us_epa: {
      scale: 'us_epa',
      scaleName: 'US EPA AQI',
      value: 160,
      category: 'Unhealthy',
      colors: {
        bg: 'bg-rose-600',
        text: 'text-rose-700',
        border: 'border-rose-300',
        badgeBg: 'bg-rose-100',
        hex: '#e11d48',
        ring: 'ring-rose-500/20',
        gradient: 'from-rose-50 to-rose-100',
      },
      healthAdvisory: 'Health warning',
      sensitiveGroupAdvisory: 'Sensitive groups notice',
      methodologyNote: 'US EPA Standard',
    },
    in_cpcb: {
      scale: 'in_cpcb',
      scaleName: 'Indian CPCB NAQI',
      value: 220,
      category: 'Poor',
      colors: {
        bg: 'bg-orange-500',
        text: 'text-orange-700',
        border: 'border-orange-300',
        badgeBg: 'bg-orange-100',
        hex: '#f97316',
        ring: 'ring-orange-500/20',
        gradient: 'from-orange-50 to-orange-100',
      },
      healthAdvisory: 'Health warning',
      sensitiveGroupAdvisory: 'Sensitive groups notice',
      methodologyNote: 'CPCB Standard',
    },
  },
  pollutants: {
    pm25: { code: 'pm25', name: 'PM2.5', value: 75, unit: 'µg/m³', whoStandard24h: 15, healthImpact: 'Deep lung penetration', sources: ['Traffic'], status: 'hazardous' },
    pm10: { code: 'pm10', name: 'PM10', value: 120, unit: 'µg/m³', whoStandard24h: 45, healthImpact: 'Upper respiratory', sources: ['Dust'], status: 'elevated' },
    no2: { code: 'no2', name: 'NO2', value: 45, unit: 'µg/m³', whoStandard24h: 25, healthImpact: 'Airway inflammation', sources: ['Combustion'], status: 'elevated' },
    o3: { code: 'o3', name: 'O3', value: 30, unit: 'µg/m³', whoStandard24h: 100, healthImpact: 'Chest tightness', sources: ['Sunlight photochemical'], status: 'safe' },
    so2: { code: 'so2', name: 'SO2', value: 10, unit: 'µg/m³', whoStandard24h: 40, healthImpact: 'Bronchoconstriction', sources: ['Power plants'], status: 'safe' },
    co: { code: 'co', name: 'CO', value: 1.2, unit: 'mg/m³', whoStandard24h: 4, healthImpact: 'Oxygen delivery reduction', sources: ['Vehicular exhaust'], status: 'safe' },
  },
  weather: {
    temperatureC: 18,
    humidityPercent: 65,
    windSpeedKmh: 6,
    windDirectionDegrees: 180,
    windDirectionCompass: 'S',
    atmosphericPressureHpa: 1014,
    inversionRisk: 'High',
    inversionExplanation: 'Surface radiative cooling traps ground-level emissions.',
    weatherPollutionSeparationDisclaimer: 'Meteorology dictates dispersion volume, not pollutant chemical toxicity.',
  },
  hourlyForecast: [],
  dataSource: {
    type: 'live',
    provider: 'Open-Meteo',
    details: 'Verified atmospheric telemetry',
  },
};

const mockProfile: UserProfile = {
  locationName: 'Test City',
  commuteMethod: 'walk',
  dailyOutdoorTimeHours: 1.5,
  outdoorActivityLevel: 'moderate',
  householdContext: {
    hasInfantsOrChildren: true,
    hasElderlyMembers: false,
    hasRespiratoryCondition: false,
    hasHeartCondition: false,
    petsGoOutdoors: false,
  },
  personalPreferences: {
    maskPreference: 'willing_to_wear',
    hasHomeAirPurifier: true,
    purifierHePaRated: true,
    canWorkFromHome: true,
    hasIndoorPlants: true,
  },
};

describe('Recommendation Service & Deterministic Fallback', () => {
  it('generates deterministic fallback recommendations when AI key is omitted', async () => {
    const result = await generateRecommendations(
      'Should I go for a jog right now?',
      mockAQIData,
      mockProfile
    );

    assert.ok(result);
    assert.ok(typeof result.answer === 'string' && result.answer.length > 0);
    assert.ok(Array.isArray(result.recommendations));
    assert.ok(result.recommendations.length > 0);

    // With severity Unhealthy, indoor safety should be prioritized
    const indoorRec = result.recommendations.find((r) => r.category === 'indoor');
    assert.ok(indoorRec, 'Should provide indoor guidance under Unhealthy AQI');
    assert.equal(indoorRec?.priority, 'high');
  });

  it('suggests lower emission commute alternative when profile commute is walking/biking/transit', async () => {
    const cyclingProfile: UserProfile = {
      ...mockProfile,
      commuteMethod: 'bicycle',
    };

    const result = await generateRecommendations(
      'What commute mode should I use?',
      mockAQIData,
      cyclingProfile
    );

    const commuteRec = result.recommendations.find((r) => r.category === 'commute');
    assert.ok(commuteRec, 'Should suggest commute action');
    assert.ok(commuteRec?.description.includes('bicycle'));
  });

  it('handles Good AQI appropriately with outdoor-safe recommendations', async () => {
    const goodAQIData: AirQualityData = {
      ...mockAQIData,
      aqi: 28,
      severity: 'Good',
    };

    const result = await generateRecommendations(
      'Can I exercise outside?',
      goodAQIData,
      mockProfile
    );

    const outdoorRec = result.recommendations.find((r) => r.category === 'outdoor');
    assert.ok(outdoorRec, 'Should provide outdoor guidance for Good AQI');
    assert.ok(outdoorRec?.title.toLowerCase().includes('safe') || outdoorRec?.description.toLowerCase().includes('acceptable'));
  });

  it('never recommends generic outdoor safety for CPCB Very Poor AQI', async () => {
    const veryPoor: AirQualityData = {
      ...mockAQIData,
      activeScale: 'in_cpcb',
      aqi: 350,
      severity: 'Very Poor',
      dataSource: { ...mockAQIData.dataSource, type: 'live' },
    };

    const result = await generateRecommendations('Is it safe to jog outside?', veryPoor, mockProfile);
    const outdoorSafe = result.recommendations.find((r) =>
      r.category === 'outdoor' &&
      /generally safe|normal activities|proceed with outdoor/i.test(`${r.title} ${r.description} ${r.recommendedAction}`)
    );
    assert.equal(outdoorSafe, undefined);
    assert.ok(result.recommendations.some((r) => r.category === 'indoor'));
  });

  it('treats stale readings as insufficient instead of inventing guidance', async () => {
    const stale: AirQualityData = {
      ...mockAQIData,
      freshness: { isStale: true, minutesOld: 300, label: 'Stale Telemetry (5h old)' },
      dataSource: { ...mockAQIData.dataSource, type: 'live' },
    };

    const result = await generateRecommendations('Can I exercise now?', stale, mockProfile);
    assert.ok(result.answer.toLowerCase().includes('cannot') || result.answer.toLowerCase().includes('unavailable'));
    assert.ok(result.limitations);
  });

  it('treats missing pollutant readings as unavailable', async () => {
    const missing: AirQualityData = {
      ...mockAQIData,
      pollutants: {
        ...mockAQIData.pollutants,
        pm25: { ...mockAQIData.pollutants.pm25, value: null },
        pm10: { ...mockAQIData.pollutants.pm10, value: null },
        no2: { ...mockAQIData.pollutants.no2, value: null },
        o3: { ...mockAQIData.pollutants.o3, value: null },
        so2: { ...mockAQIData.pollutants.so2, value: null },
        co: { ...mockAQIData.pollutants.co, value: null },
      },
    };

    const result = await generateRecommendations('What should I do?', missing, mockProfile);
    assert.ok(result.limitations);
    assert.ok(result.recommendations.every((r) => r.priority === 'high'));
  });

  it('adds vulnerable-household guidance', async () => {
    const unhealthy: AirQualityData = {
      ...mockAQIData,
      activeScale: 'us_epa',
      aqi: 175,
      severity: 'Unhealthy',
    };

    const result = await generateRecommendations('How should my family prepare?', unhealthy, mockProfile);
    assert.ok(result.recommendations.some((r) => r.category === 'family'));
  });

  it('preserves live GenAI prose answer and forwards conversationHistory', async () => {
    const originalFetch = globalThis.fetch;
    const originalKey = process.env.GEMINI_API_KEY;
    let capturedBody: string | undefined;

    process.env.GEMINI_API_KEY = 'test-gemini-key';
    globalThis.fetch = (async (_url: string | URL | Request, init?: RequestInit) => {
      capturedBody = typeof init?.body === 'string' ? init.body : undefined;
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify({
                      text: 'Use metro transit and run your HEPA purifier indoors today.',
                      reasoningSteps: ['Evaluated PM2.5 = 75 µg/m³'],
                      suggestedFollowUps: ['Should we keep windows closed tonight?'],
                    }),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }) as typeof fetch;

    try {
      const result = await generateRecommendations(
        'Follow-up on commute',
        mockAQIData,
        mockProfile,
        [{ sender: 'user', text: 'Previous turn about outdoor exercise' }]
      );
      assert.equal(result.answer, 'Use metro transit and run your HEPA purifier indoors today.');
      assert.ok(result.recommendations.length > 0);
      assert.deepEqual(result.suggestedFollowUps, ['Should we keep windows closed tonight?']);
      assert.ok(capturedBody?.includes('Previous turn about outdoor exercise'));
    } finally {
      globalThis.fetch = originalFetch;
      if (originalKey === undefined) {
        delete process.env.GEMINI_API_KEY;
      } else {
        process.env.GEMINI_API_KEY = originalKey;
      }
    }
  });
});
