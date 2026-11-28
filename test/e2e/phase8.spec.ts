import { test, expect } from '@playwright/test';
import path from 'node:path';

test('Phase 8 dashboard, city intelligence and solutions navigation', async ({ page }) => {
  test.setTimeout(120_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  await expect(page.getByText(/The Planetary/i).first()).toBeVisible();
  await page.screenshot({
    path: path.join('test-results', 'screenshots', '01-main-landing.png'),
    fullPage: false,
  });

  await page.getByRole('button', { name: 'Air Quality Intelligence' }).click();
  await expect(page.getByRole('heading', { name: 'Air Quality Intelligence' })).toBeVisible();
  await page.screenshot({
    path: path.join('test-results', 'screenshots', '02-air-quality-intelligence.png'),
    fullPage: false,
  });

  await page.getByText('Ludhiana').first().click();
  await expect(page.getByText(/monitoring stations/i).first()).toBeVisible();
  await page.screenshot({
    path: path.join('test-results', 'screenshots', '03-city-detail.png'),
    fullPage: false,
  });

  await page.getByRole('button', { name: 'Solutions' }).click();
  await expect(page.getByRole('heading', { name: 'Practical pollution solutions' })).toBeVisible();
  await page.screenshot({
    path: path.join('test-results', 'screenshots', '04-solutions-centre.png'),
    fullPage: false,
  });

  for (const category of ['Indoor Air', 'Smart Commute', 'Family Wellness', 'Sustainable Choices']) {
    await page.getByRole('button', { name: new RegExp(category, 'i') }).click();
    await expect(page.getByText(category).first()).toBeVisible();
  }
  await page.screenshot({
    path: path.join('test-results', 'screenshots', '05-sustainable-choices.png'),
    fullPage: false,
  });
});

test('Phase 8 mobile dashboard', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByText(/The Planetary/i).first()).toBeVisible();
  await page.screenshot({
    path: path.join('test-results', 'screenshots', '06-mobile-dashboard.png'),
    fullPage: false,
  });
});
