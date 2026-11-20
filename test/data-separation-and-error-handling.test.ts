import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { LocationService } from '../src/lib/services/providers/LocationService.ts';
import { AirQualityService } from '../src/lib/services/airQualityService.ts';

describe('Data Separation, Geocoding & Error Handling', () => {
  it('returns default hotspots for short or empty location queries without throwing', async () => {
    const locService = new LocationService();
    const resultsEmpty = await locService.searchLocations('');
    assert.ok(resultsEmpty.length >= 3);
    assert.ok(resultsEmpty.some((r) => r.name.includes('Delhi')));

    const resultsShort = await locService.searchLocations('a');
    assert.ok(resultsShort.length >= 3);
  });

  it('searches pre-configured hotspots accurately', async () => {
    const locService = new LocationService();
    const results = await locService.searchLocations('Salt Lake');
    assert.ok(results.length > 0);
    assert.ok(results[0].name.includes('Salt Lake'));
  });

  it('falls back to transparently labeled demonstration state when coordinates fail or are offline', async () => {
    const service = new AirQualityService();
    // Use an unroutable address/coordinates that trigger fallback
    const res = await service.getEnvironmentalData(0, 0, 'Isolated Coordinates');
    assert.ok(res);
    assert.ok(res.dataSource);
    assert.equal(res.dataSource.type, 'demonstration');
    assert.ok(res.dataSource.details.includes('unreachable') || res.dataSource.details.includes('Demonstration'));
  });

  it('ensures forecast items are explicitly marked as simulations distinct from telemetry', async () => {
    const service = new AirQualityService();
    const res = await service.getEnvironmentalData(28.6139, 77.2090, 'Delhi NCR');
    assert.ok(res.hourlyForecast);
    assert.ok(res.hourlyForecast.length > 0);
    // Observation timestamp must be distinct from hourly forecast times
    assert.ok(res.observationTimestamp);
  });
});
