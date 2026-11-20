import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  classifyByScale,
  calculateCpcbSubIndex,
  calculateIndianCpcbAqi,
  AQI_SCALES,
} from '../src/lib/aqi-classification.ts';

describe('AQI Classification & Multi-Scale Engine', () => {
  describe('US EPA AQI Classification', () => {
    it('correctly classifies Good (0-50)', () => {
      const res = classifyByScale('us_epa', 35);
      assert.equal(res.category, 'Good');
      assert.equal(res.scale, 'us_epa');
      assert.equal(res.value, 35);
    });

    it('correctly classifies Moderate (51-100)', () => {
      const res = classifyByScale('us_epa', 75);
      assert.equal(res.category, 'Moderate');
    });

    it('correctly classifies Unhealthy for Sensitive Groups (101-150)', () => {
      const res = classifyByScale('us_epa', 125);
      assert.equal(res.category, 'Unhealthy for Sensitive Groups');
    });

    it('correctly classifies Unhealthy (151-200)', () => {
      const res = classifyByScale('us_epa', 175);
      assert.equal(res.category, 'Unhealthy');
    });

    it('correctly classifies Very Unhealthy (201-300)', () => {
      const res = classifyByScale('us_epa', 250);
      assert.equal(res.category, 'Very Unhealthy');
    });

    it('correctly classifies Hazardous (301-500+)', () => {
      const res = classifyByScale('us_epa', 420);
      assert.equal(res.category, 'Hazardous');
    });
  });

  describe('Indian CPCB NAQI Classification', () => {
    it('correctly classifies Indian categories with official labels', () => {
      assert.equal(classifyByScale('in_cpcb', 40).category, 'Good');
      assert.equal(classifyByScale('in_cpcb', 85).category, 'Satisfactory');
      assert.equal(classifyByScale('in_cpcb', 160).category, 'Moderate');
      assert.equal(classifyByScale('in_cpcb', 240).category, 'Poor');
      assert.equal(classifyByScale('in_cpcb', 350).category, 'Very Poor');
      assert.equal(classifyByScale('in_cpcb', 450).category, 'Severe');
    });

    it('calculates official CPCB sub-index for PM2.5 breakpoints', () => {
      // 0-30 µg/m³ -> 0-50 index
      assert.equal(calculateCpcbSubIndex('pm25', 15), 25);
      // 31-60 µg/m³ -> 51-100 index
      assert.equal(calculateCpcbSubIndex('pm25', 45), 75);
      // 61-90 µg/m³ -> 101-200 index
      assert.equal(calculateCpcbSubIndex('pm25', 75), 149);
      // 91-120 µg/m³ -> 201-300 index
      assert.equal(calculateCpcbSubIndex('pm25', 105), 249);
      // 121-250 µg/m³ -> 301-400 index
      assert.equal(calculateCpcbSubIndex('pm25', 185), 350);
      // 250+ µg/m³ -> 401-500+ index
      const severeIndex = calculateCpcbSubIndex('pm25', 300);
      assert.ok(severeIndex && severeIndex >= 400);
    });

    it('calculates official CPCB sub-index for PM10 breakpoints', () => {
      assert.equal(calculateCpcbSubIndex('pm10', 40), 40);
      assert.equal(calculateCpcbSubIndex('pm10', 80), 80);
      assert.equal(calculateCpcbSubIndex('pm10', 150), 134);
      assert.equal(calculateCpcbSubIndex('pm10', 300), 250);
    });

    it('handles negative or invalid concentration values gracefully', () => {
      assert.equal(calculateCpcbSubIndex('pm25', -10), null);
      assert.equal(calculateCpcbSubIndex('pm25', NaN), null);
      // @ts-expect-error test invalid input
      assert.equal(calculateCpcbSubIndex('pm25', null), null);
    });
  });

  describe('Official CPCB Multi-Pollutant Decision Rule', () => {
    it('requires at least 3 monitored pollutants per CPCB standard', () => {
      // Only 2 pollutants
      const result = calculateIndianCpcbAqi({
        pm25: 85,
        no2: 45,
      });

      assert.equal(result.isCpcbCompliant, false);
      assert.ok(result.nonComplianceReason?.includes('>=3 pollutants'));
      assert.ok(result.classification?.isEstimatedOrPartial);
    });

    it('requires at least one particulate measurement (PM2.5 or PM10)', () => {
      // 3 pollutants but NO PM
      const result = calculateIndianCpcbAqi({
        no2: 45,
        so2: 20,
        co: 1.2,
      });

      assert.equal(result.isCpcbCompliant, false);
      assert.ok(result.nonComplianceReason?.includes('particulate measurement'));
    });

    it('computes compliant CPCB AQI using maximum sub-index when criteria are met', () => {
      const result = calculateIndianCpcbAqi({
        pm25: 110, // subIndex ~ 266 (Poor)
        pm10: 80,  // subIndex ~ 80 (Satisfactory)
        no2: 30,   // subIndex ~ 38 (Good)
        so2: 15,   // subIndex ~ 19 (Good)
      });

      assert.equal(result.isCpcbCompliant, true);
      assert.equal(result.dominantPollutant, 'PM25');
      assert.ok(result.overallAqi && result.overallAqi > 250 && result.overallAqi < 280);
      assert.equal(result.classification?.category, 'Poor');
    });
  });

  describe('European Air Quality Index (EAQI)', () => {
    it('correctly classifies European AQI bands', () => {
      assert.equal(classifyByScale('eu_eaqi', 15).category, 'Very Good');
      assert.equal(classifyByScale('eu_eaqi', 35).category, 'Good');
      assert.equal(classifyByScale('eu_eaqi', 55).category, 'Medium');
      assert.equal(classifyByScale('eu_eaqi', 75).category, 'Poor');
      assert.equal(classifyByScale('eu_eaqi', 95).category, 'Very Poor');
      assert.equal(classifyByScale('eu_eaqi', 120).category, 'Extremely Poor');
    });
  });
});
