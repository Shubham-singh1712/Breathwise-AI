import { describe, it, mock } from 'node:test';
import assert from 'node:assert/strict';
import { checkPersistentRateLimit } from '../src/lib/server/rate-limit.ts';
import database from '../src/lib/server/database.ts';
import { cpcbProvider } from '../src/lib/services/providers/CpcbDataGovInProvider.ts';
import {
  mapWmoWeatherCodeToCondition,
  WeatherProvider,
} from '../src/lib/services/providers/WeatherProvider.ts';
import { AirQualityProvider } from '../src/lib/services/providers/AirQualityProvider.ts';
import { assessAirQualitySafety, normalizeSeverity } from '../src/lib/services/airQualitySafety.ts';
import {
  evaluateInversionRisk,
  formatDegreesToCompass,
  getAQIColor,
  getAQISeverity,
} from '../src/lib/aqi-utils.ts';
import { DEMO_CITIES } from '../src/lib/mock-data.ts';

describe('Persistent Security, Rate Limits & Request Guards', () => {
  it('enforces persistent SQLite rate limits and resets after window', () => {
    const key = `persist-rl-${Date.now()}`;
    const start = 2_000_000;
    try {
      assert.equal(checkPersistentRateLimit(key, 2, 10_000, start).allowed, true);
      assert.equal(checkPersistentRateLimit(key, 2, 10_000, start + 100).allowed, true);
      const blocked = checkPersistentRateLimit(key, 2, 10_000, start + 200);
      assert.equal(blocked.allowed, false);
      assert.ok(blocked.retryAfterSeconds >= 1);

      const reset = checkPersistentRateLimit(key, 2, 10_000, start + 10_001);
      assert.equal(reset.allowed, true);
    } finally {
      database.prepare('DELETE FROM rate_limits WHERE key = ?').run(key);
    }
  });
});

describe('CPCB Nearest, Station ID & Any-State Discovery', () => {
  it('discovers nearest stations, single station by ID, and any-state city stations', async () => {
    const prevKey = process.env.DATA_GOV_IN_API_KEY;
    process.env.DATA_GOV_IN_API_KEY = 'test-key-extended';
    const originalFetch = globalThis.fetch;

    const records = [
      {
        country: 'India',
        state: 'Delhi',
        city: 'Delhi',
        station: 'Anand Vihar, Delhi - DPCC',
        last_update: '28-11-2026 16:00:00',
        latitude: '28.6468',
        longitude: '77.3164',
        pollutant_id: 'PM2.5',
        min_value: '100',
        max_value: '200',
        avg_value: '140',
      },
      {
        country: 'India',
        state: 'Delhi',
        city: 'Delhi',
        station: 'Anand Vihar, Delhi - DPCC',
        last_update: '28-11-2026 16:00:00',
        latitude: '28.6468',
        longitude: '77.3164',
        pollutant_id: 'PM10',
        min_value: '150',
        max_value: '250',
        avg_value: '210',
      },
      {
        country: 'India',
        state: 'Delhi',
        city: 'Delhi',
        station: 'Anand Vihar, Delhi - DPCC',
        last_update: '28-11-2026 16:00:00',
        latitude: '28.6468',
        longitude: '77.3164',
        pollutant_id: 'NO2',
        min_value: '20',
        max_value: '50',
        avg_value: '35',
      },
    ];

    globalThis.fetch = mock.fn(async () =>
      new Response(
        JSON.stringify({ status: 'ok', total: 3, count: 3, records }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    ) as typeof fetch;

    try {
      const nearest = await cpcbProvider.fetchNearestStations(28.65, 77.31, 50);
      assert.equal(nearest.length, 1);
      assert.equal(nearest[0].stationId, 'anand-vihar-delhi-dpcc');

      const byId = await cpcbProvider.fetchStationById('anand-vihar-delhi-dpcc');
      assert.equal(byId?.city, 'Delhi');

      const anyState = await cpcbProvider.fetchStationsByCity_AnyState('Delhi');
      assert.equal(anyState.length, 1);
    } finally {
      globalThis.fetch = originalFetch;
      if (prevKey) process.env.DATA_GOV_IN_API_KEY = prevKey;
      else delete process.env.DATA_GOV_IN_API_KEY;
    }
  });
});

describe('Weather Provider & Safety Classification Coverage', () => {
  it('maps full range of WMO weather codes accurately', () => {
    const codes = [0, 1, 2, 3, 45, 48, 51, 53, 55, 61, 63, 65, 71, 73, 75, 77, 80, 85, 95, 96, 999];
    for (const c of codes) {
      assert.ok(mapWmoWeatherCodeToCondition(c).length > 3);
    }
  });

  it('parses Open-Meteo live weather observation cleanly', async () => {
    const originalFetch = globalThis.fetch;
    globalThis.fetch = mock.fn(async () =>
      new Response(
        JSON.stringify({
          current: {
            temperature_2m: 14.5,
            relative_humidity_2m: 85,
            wind_speed_10m: 3.1,
            wind_direction_10m: 270,
            surface_pressure: 1015,
            precipitation: 0,
            weather_code: 45,
          },
          hourly: { precipitation_probability: [10] },
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      )
    ) as typeof fetch;
    try {
      const provider = new WeatherProvider();
      const obs = await provider.fetchWeather(28.61, 77.21);
      assert.equal(obs?.temperatureC, 14.5);
      assert.equal(obs?.weatherConditionLabel, 'Fog / Low Stratus');
      assert.equal(obs?.inversionRisk, 'Severe');
    } finally {
      globalThis.fetch = originalFetch;
    }
  });

  it('normalizes severity across CPCB, US EPA, and EU EAQI scales', () => {
    const base = DEMO_CITIES['delhi-winter-smog'];
    assert.equal(normalizeSeverity({ ...base, activeScale: 'in_cpcb', aqi: 420, severity: '' as never }), 'Severe');
    assert.equal(normalizeSeverity({ ...base, activeScale: 'us_epa', aqi: 175, severity: '' as never }), 'Unhealthy');
    assert.equal(normalizeSeverity({ ...base, activeScale: 'eu_eaqi', aqi: 75, severity: '' as never }), 'Poor');

    const safety = assessAirQualitySafety({
      ...base,
      observationTimestamp: new Date().toISOString(),
      freshness: { isStale: false, minutesOld: 4, label: 'Live' },
      dataSource: { ...base.dataSource, type: 'live' },
    });
    assert.equal(safety.level, 'high');
  });

  it('evaluates AQI categories, color tokens, compass directions, and inversion risk', () => {
    assert.equal(getAQISeverity(35), 'Good');
    assert.equal(getAQISeverity(85), 'Moderate');
    assert.equal(getAQISeverity(125), 'Unhealthy for Sensitive Groups');
    assert.equal(getAQISeverity(175), 'Unhealthy');
    assert.equal(getAQISeverity(240), 'Very Unhealthy');
    assert.equal(getAQISeverity(450), 'Hazardous');

    assert.equal(getAQIColor(35).hex, '#10b981');
    assert.equal(getAQIColor(85).hex, '#f59e0b');
    assert.equal(getAQIColor(125).hex, '#f97316');

    assert.equal(formatDegreesToCompass(0), 'N');
    assert.equal(formatDegreesToCompass(90), 'E');
    assert.equal(formatDegreesToCompass(180), 'S');
    assert.equal(formatDegreesToCompass(270), 'W');

    assert.equal(evaluateInversionRisk(10, 4, 85).risk, 'Severe');
    assert.equal(evaluateInversionRisk(14, 10, 72).risk, 'High');
    assert.equal(evaluateInversionRisk(22, 15, 50).risk, 'Moderate');
    assert.equal(evaluateInversionRisk(26, 20, 40).risk, 'Low');
  });

  it('covers airQualitySafety missing, stale, demonstration, and EU EAQI branches', () => {
    const missing = assessAirQualitySafety(undefined);
    assert.equal(missing.level, 'unknown');
    assert.equal(missing.insufficientData, true);

    const base = DEMO_CITIES['delhi-winter-smog'];
    const demoCheck = assessAirQualitySafety(base);
    assert.equal(demoCheck.isDemonstration, true);
    assert.ok(demoCheck.uncertaintyReason?.includes('demonstration'));

    const staleCheck = assessAirQualitySafety({
      ...base,
      dataSource: { ...base.dataSource, type: 'live' },
      freshness: { isStale: true, minutesOld: 900, label: '15 hours old' },
    });
    assert.equal(staleCheck.isStale, true);
    assert.equal(staleCheck.insufficientData, true);

    const euCritical = assessAirQualitySafety({
      ...base,
      activeScale: 'eu_eaqi',
      aqi: 120,
      severity: 'Severe',
      dataSource: { ...base.dataSource, type: 'live' },
      freshness: { isStale: false, minutesOld: 5, label: 'Live' },
    });
    assert.equal(euCritical.category, 'Severe');
    assert.equal(euCritical.level, 'critical');
  });
});

describe('AirQualityProvider Open-Meteo Observations & Error Paths', () => {
  it('parses live Open-Meteo air-quality observations, converts CO, and preserves nulls', async () => {
    const provider = new AirQualityProvider();
    const fetchMock = mock.method(globalThis, 'fetch', async () =>
      new Response(
        JSON.stringify({
          current: {
            time: '2026-11-29T12:00:00Z',
            us_aqi: 162,
            european_aqi: 74,
            pm2_5: 76.4,
            pm10: null,
            nitrogen_dioxide: 41.2,
            ozone: 28.5,
            sulphur_dioxide: null,
            carbon_monoxide: 1450,
          },
          hourly: {
            time: [
              new Date(Date.now() + 3_600_000).toISOString(),
              new Date(Date.now() + 7_200_000).toISOString(),
            ],
            pm2_5: [72.1, null],
            pm10: [110, 105],
            us_aqi: [158, 152],
            european_aqi: [70, 68],
          },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );
    try {
      const result = await provider.fetchAirQuality(28.6139, 77.209);
      assert.equal(result.current.usAqi, 162);
      assert.equal(result.current.pm25, 76.4);
      assert.equal(result.current.pm10, null);
      assert.equal(result.current.so2, null);
      assert.equal(result.current.co, 1.45);
      assert.equal(result.forecasts.length, 2);
      assert.equal(result.forecasts[1].pm25, null);
    } finally {
      fetchMock.mock.restore();
    }
  });

  it('throws on upstream HTTP errors and malformed payloads', async () => {
    const provider = new AirQualityProvider();
    const errFetch = mock.method(globalThis, 'fetch', async () =>
      new Response('Bad Gateway', { status: 502, statusText: 'Bad Gateway' })
    );
    try {
      await assert.rejects(() => provider.fetchAirQuality(28.6, 77.2), /HTTP 502/);
    } finally {
      errFetch.mock.restore();
    }

    const badSchemaFetch = mock.method(globalThis, 'fetch', async () =>
      new Response(JSON.stringify({ current: 'invalid' }), { status: 200 })
    );
    try {
      await assert.rejects(() => provider.fetchAirQuality(28.6, 77.2), /Invalid response structure/);
    } finally {
      badSchemaFetch.mock.restore();
    }
  });
});
