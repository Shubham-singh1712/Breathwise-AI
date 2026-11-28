import { test, expect } from '@playwright/test';

const MOCK_CITIES_PAYLOAD = {
  data: [
    {
      city: 'Delhi',
      state: 'Delhi',
      stationCount: 2,
      available: true,
      representativeStation: {
        stationId: 'del-anand-vihar',
        stationName: 'Anand Vihar, Delhi - DPCC',
        city: 'Delhi',
        state: 'Delhi',
        latitude: 28.6468,
        longitude: 77.3164,
        operatingAgency: 'DPCC',
        aqiValue: 312,
        aqiCategory: 'Very Poor',
        dominantPollutant: 'PM2.5',
        pollutantMeasurements: {
          'PM2.5': { min: 110, max: 180, avg: 136, unit: 'µg/m³' },
          PM10: { min: 200, max: 320, avg: 268, unit: 'µg/m³' },
          NO2: { min: 35, max: 70, avg: 52, unit: 'µg/m³' },
        },
        pollutantSubIndices: { pm25: 312, pm10: 218, no2: 65 },
        isCpcbCompliant: true,
        complianceNote: 'Calculated via CPCB 3-pollutant minimum rule.',
        provider: 'data.gov.in/CPCB',
        measurementType: 'cpcb_methodology_calculated',
        observationTimestamp: new Date().toISOString(),
        freshnessStatus: 'live',
        dataQualityStatus: 'valid',
      },
      allStations: [
        {
          stationId: 'del-anand-vihar',
          stationName: 'Anand Vihar, Delhi - DPCC',
          city: 'Delhi',
          state: 'Delhi',
          latitude: 28.6468,
          longitude: 77.3164,
          operatingAgency: 'DPCC',
          aqiValue: 312,
          aqiCategory: 'Very Poor',
          dominantPollutant: 'PM2.5',
          pollutantMeasurements: {
            'PM2.5': { min: 110, max: 180, avg: 136, unit: 'µg/m³' },
            PM10: { min: 200, max: 320, avg: 268, unit: 'µg/m³' },
            NO2: { min: 35, max: 70, avg: 52, unit: 'µg/m³' },
          },
          pollutantSubIndices: { pm25: 312, pm10: 218, no2: 65 },
          isCpcbCompliant: true,
          complianceNote: 'Calculated via CPCB 3-pollutant minimum rule.',
          provider: 'data.gov.in/CPCB',
          measurementType: 'cpcb_methodology_calculated',
          observationTimestamp: new Date().toISOString(),
          freshnessStatus: 'live',
          dataQualityStatus: 'valid',
        },
      ],
    },
    {
      city: 'Ludhiana',
      state: 'Punjab',
      stationCount: 1,
      available: true,
      representativeStation: {
        stationId: 'lud-pau',
        stationName: 'Punjab Agricultural University, Ludhiana - PPCB',
        city: 'Ludhiana',
        state: 'Punjab',
        latitude: 30.901,
        longitude: 75.806,
        operatingAgency: 'PPCB',
        aqiValue: 184,
        aqiCategory: 'Moderate',
        dominantPollutant: 'PM10',
        pollutantMeasurements: {
          'PM2.5': { min: 60, max: 100, avg: 82, unit: 'µg/m³' },
          PM10: { min: 180, max: 260, avg: 226, unit: 'µg/m³' },
          NO2: { min: 20, max: 45, avg: 31, unit: 'µg/m³' },
        },
        pollutantSubIndices: { pm25: 173, pm10: 184, no2: 39 },
        isCpcbCompliant: true,
        complianceNote: 'Calculated via CPCB 3-pollutant minimum rule.',
        provider: 'data.gov.in/CPCB',
        measurementType: 'cpcb_methodology_calculated',
        observationTimestamp: new Date().toISOString(),
        freshnessStatus: 'live',
        dataQualityStatus: 'valid',
      },
      allStations: [
        {
          stationId: 'lud-pau',
          stationName: 'Punjab Agricultural University, Ludhiana - PPCB',
          city: 'Ludhiana',
          state: 'Punjab',
          latitude: 30.901,
          longitude: 75.806,
          operatingAgency: 'PPCB',
          aqiValue: 184,
          aqiCategory: 'Moderate',
          dominantPollutant: 'PM10',
          pollutantMeasurements: {
            'PM2.5': { min: 60, max: 100, avg: 82, unit: 'µg/m³' },
            PM10: { min: 180, max: 260, avg: 226, unit: 'µg/m³' },
            NO2: { min: 20, max: 45, avg: 31, unit: 'µg/m³' },
          },
          pollutantSubIndices: { pm25: 173, pm10: 184, no2: 39 },
          isCpcbCompliant: true,
          complianceNote: 'Calculated via CPCB 3-pollutant minimum rule.',
          provider: 'data.gov.in/CPCB',
          measurementType: 'cpcb_methodology_calculated',
          observationTimestamp: new Date().toISOString(),
          freshnessStatus: 'live',
          dataQualityStatus: 'valid',
        },
      ],
    },
  ],
};

test.describe('Phase 9: India Air Intelligence, Commute Simulator & Cross-Tab Sync', () => {
  test('city intelligence cards, pollutant matrix, and tab state preservation', async ({ page }) => {
    test.setTimeout(25_000);
    await page.route('**/api/air-quality/cities', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(MOCK_CITIES_PAYLOAD),
      });
    });

    await page.route('**/api/air-quality/city/*', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ data: MOCK_CITIES_PAYLOAD.data[0].allStations }),
      });
    });

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/');
    await page.waitForLoadState('domcontentloaded');

    // Navigate to Air Quality Intelligence tab
    await page.getByRole('button', { name: 'Air Quality Intelligence' }).click();
    await expect(page.getByRole('heading', { name: 'Air Quality Intelligence' })).toBeVisible();

    // City cards strip and 6-pollutant matrix should be visible
    await expect(page.getByText(/India City Intelligence Cards/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Observed Concentrations & Locally Calculated NAQI Sub-Indices/i)).toBeVisible();

    // Select Ludhiana city card and verify detail panel + URL sync
    const ludhianaCard = page.locator('button', { hasText: 'Ludhiana' }).first();
    await ludhianaCard.click();
    await expect(page).toHaveURL(/city=Ludhiana/);
    await expect(page.getByRole('button', { name: /Ask AI About Ludhiana Station/i })).toBeVisible();

    // Rapid city switch: Delhi -> Ludhiana -> verify Ludhiana remains active
    await page.locator('main button', { hasText: 'Delhi' }).first().click();
    await expect(page).toHaveURL(/city=Delhi/);
    await page.locator('main button', { hasText: 'Ludhiana' }).first().click();
    await expect(page).toHaveURL(/city=Ludhiana/);

    // Switch to Solutions tab without page reload and verify Ludhiana sync
    await page.getByRole('button', { name: 'Solutions' }).click();
    await expect(page.getByRole('heading', { name: 'Practical pollution solutions' })).toBeVisible();
    await expect(page.getByText(/Ludhiana/i).first()).toBeVisible();

    // Navigate to AI Assistant via Solutions CTA and verify Ludhiana context in prompt
    await page.getByRole('button', { name: /Ask the AI about this category/i }).click();
    await expect(page.getByText(/Ludhiana/i).first()).toBeVisible();
  });

  test('commute carbon & cost simulator calculates, toggles period, and persists across reload', async ({ page }) => {
    test.setTimeout(25_000);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?tab=impact');
    await page.waitForLoadState('networkidle');

    const simSection = page.getByRole('region', {
      name: /Commute Carbon Footprint and Financial Savings Simulator/i,
    });
    await expect(simSection).toBeVisible();

    // Update one-way distance to 10 km
    const distanceInput = simSection.getByLabel('One-way distance in kilometers');
    await distanceInput.fill('10');

    // Toggle Annual (12 mo)
    await simSection.getByRole('button', { name: 'Annual (12 mo)' }).click();
    await expect(simSection.getByText(/Est\. CO2e Avoided \(annual\)/i)).toBeVisible();

    // Reload page and confirm localStorage persistence kept Annual + 10 km
    await page.reload();
    await page.waitForLoadState('networkidle');
    const simAfterReload = page.getByRole('region', {
      name: /Commute Carbon Footprint and Financial Savings Simulator/i,
    });
    await expect(simAfterReload.getByLabel('One-way distance in kilometers')).toHaveValue('10');
    await expect(simAfterReload.getByText(/Est\. CO2e Avoided \(annual\)/i)).toBeVisible();
  });
});
