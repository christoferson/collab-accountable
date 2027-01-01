import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

async function saveSettings(page: Page, name: string, days: string) {
  await page.getByRole('textbox', { name: 'Company name' }).fill(name);
  await page.getByRole('textbox', { name: 'Days before a deal is going cold' }).fill(days);
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Settings saved')).toBeVisible();
}

test('saved settings show in the sidebar and change what is going cold, also after a reload', async ({ page }) => {
  const nothingCold = page.getByText('Nothing is going cold. Every open deal has had activity in the last 365 days.');
  await page.goto('/insights');
  await expect(page.getByRole('table', { name: /going cold/i })).toBeVisible();

  await page.getByRole('button', { name: /^Account of/ }).click();
  await page.getByRole('link', { name: 'Company settings' }).click();
  await saveSettings(page, 'Kite Works', '365');
  await expect(page.locator('aside').getByText('Kite Works')).toBeVisible();
  await expect(page.getByText(/^Last changed by Dana Lee on 15 Jun 2026/)).toBeVisible();

  await page.getByRole('link', { name: 'Insights' }).click();
  await expect(nothingCold).toBeVisible();

  await page.reload();
  await expect(nothingCold).toBeVisible();
  await expect(page.locator('aside').getByText('Kite Works')).toBeVisible();
});

test('a long company name with no spaces stays inside the sidebar', async ({ page }) => {
  const name = 'W'.repeat(100);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/settings');

  await saveSettings(page, name, '21');

  const sidebar = (await page.locator('aside').boundingBox())!;
  const shown = (await page.locator('aside').getByText(name).boundingBox())!;
  expect(sidebar.width).toBe(240);
  expect(shown.x + shown.width).toBeLessThanOrEqual(sidebar.x + sidebar.width);
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});
