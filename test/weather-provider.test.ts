import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mapWmoWeatherCodeToCondition } from '../src/lib/services/providers/WeatherProvider.ts';
import { evaluateInversionRisk } from '../src/lib/aqi-utils.ts';

describe('Weather Provider & Meteorological Dynamics', () => {
  it('maps standard WMO weather codes to human-readable strings', () => {
    assert.equal(mapWmoWeatherCodeToCondition(0), 'Clear Sky');
    assert.equal(mapWmoWeatherCodeToCondition(2), 'Partly Cloudy');
    assert.equal(mapWmoWeatherCodeToCondition(45), 'Fog / Low Stratus');
    assert.equal(mapWmoWeatherCodeToCondition(61), 'Slight Rain');
    assert.equal(mapWmoWeatherCodeToCondition(71), 'Slight Snowfall');
    assert.equal(mapWmoWeatherCodeToCondition(95), 'Thunderstorm');
  });

  it('evaluates severe winter inversion risk under calm, cold, humid conditions', () => {
    // Winter morning smog conditions: 12°C, 3 km/h wind, 85% humidity
    const res = evaluateInversionRisk(12, 3, 85);
    assert.equal(res.risk, 'Severe');
    assert.ok(res.explanation.includes('Stagnant boundary layer'));
  });

  it('evaluates low inversion risk under brisk windy conditions', () => {
    // Windy conditions: 22 km/h wind
    const res = evaluateInversionRisk(15, 22, 50);
    assert.equal(res.risk, 'Low');
    assert.ok(res.explanation.includes('Active atmospheric ventilation'));
  });
});

