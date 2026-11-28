import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatPollutantDisplay,
  getDataFreshness,
} from '../src/lib/aqi-classification.ts';

describe('Pollutant Formatting and Data Freshness', () => {
  describe('formatPollutantDisplay', () => {
    it('formats valid floating point concentration values with units', () => {
      const res = formatPollutantDisplay(42.348, 'µg/m³');
      assert.equal(res.displayValue, '42.3 µg/m³');
      assert.equal(res.isUnavailable, false);
    });

    it('handles null measurements honestly without substituting zero', () => {
      const res = formatPollutantDisplay(null, 'µg/m³');
      assert.equal(res.displayValue, 'N/A (Sensor Offline)');
      assert.equal(res.isUnavailable, true);
      assert.notEqual(res.displayValue, '0 µg/m³');
    });

    it('handles undefined measurements honestly without substituting zero', () => {
      const res = formatPollutantDisplay(undefined, 'µg/m³');
      assert.equal(res.displayValue, 'N/A (Sensor Offline)');
      assert.equal(res.isUnavailable, true);
    });

    it('handles NaN values honestly without crashing', () => {
      const res = formatPollutantDisplay(NaN, 'µg/m³');
      assert.equal(res.displayValue, 'N/A (Sensor Offline)');
      assert.equal(res.isUnavailable, true);
    });
  });

  describe('getDataFreshness', () => {
    it('marks recent observation (<60 mins) as fresh and live', () => {
      const tenMinsAgo = new Date(Date.now() - 10 * 60 * 1000).toISOString();
      const freshness = getDataFreshness(tenMinsAgo);
      assert.equal(freshness.isStale, false);
      assert.ok(freshness.label.includes('Live'));
      assert.ok(freshness.minutesOld <= 11);
    });

    it('marks observation older than 2 hours as stale', () => {
      const threeHoursAgo = new Date(Date.now() - 180 * 60 * 1000).toISOString();
      const freshness = getDataFreshness(threeHoursAgo);
      assert.equal(freshness.isStale, true);
      assert.ok(freshness.label.includes('Stale Telemetry'));
    });

    it('handles invalid timestamp strings without crashing', () => {
      const freshness = getDataFreshness('invalid-timestamp');
      assert.equal(freshness.isStale, true);
      assert.equal(freshness.label, 'Unknown observation time');
    });
  });
});

