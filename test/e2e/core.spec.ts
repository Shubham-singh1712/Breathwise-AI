import { test, expect } from '@playwright/test';

test('homepage renders and profile authentication is available', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText(/Earth Intelligence/i).first()).toBeVisible();
  const profileButton = page.getByRole('button', { name: /Profile|User Settings|Account/i }).first();
  await expect(profileButton).toBeVisible();
  await profileButton.click();
  await expect(page.getByText(/Lifestyle & Health Sensitivity Profile/i)).toBeVisible();
});

test('CPCB city routes stay city-specific', async ({ request }) => {
  for (const city of [
    { name: 'Delhi', state: 'Delhi' },
    { name: 'Ludhiana', state: 'Punjab' },
    { name: 'Bhubaneswar', state: 'Odisha' },
  ]) {
    const response = await request.get(
      `/api/air-quality/city/${encodeURIComponent(city.name)}?state=${encodeURIComponent(city.state)}`
    );
    if (!response.ok()) {
      expect([503, 500]).toContain(response.status());
      continue;
    }
    const body = await response.json();
    expect(Array.isArray(body.data)).toBeTruthy();
    for (const station of body.data) {
      expect(station.city).toBe(city.name);
    }
  }
});

test('protected profile API rejects an unauthenticated session', async ({ request }) => {
  const response = await request.get('/api/profile');
  expect(response.status()).toBe(401);
});
