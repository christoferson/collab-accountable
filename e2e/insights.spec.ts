import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { TODAY } from './today';

const tile = (page: Page, label: string) =>
  page.getByText(label, { exact: true }).locator('xpath=following-sibling::*');
const table = (page: Page) => page.getByRole('table', { name: 'Open deals by when they are due to close' });
const amount = async (page: Page, label: string) => Number((await tile(page, label).innerText()).replace(/\D/g, ''));

test('the forecast opens from the sidebar and adds up to the dashboard', async ({ page }) => {
  await page.goto('/');
  const dashboard = await page.getByTestId('tile-Expected revenue').innerText();

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Insights' }).click();

  await expect(tile(page, 'Total expected')).toHaveText(dashboard);
  const parts = (await amount(page, 'Next 6 months')) + (await amount(page, 'Late')) + (await amount(page, 'Later'));
  expect(parts).toBe(await amount(page, 'Total expected'));
});

test('a deal moved to Won leaves the forecast', async ({ page }) => {
  await page.goto('/insights');
  const link = table(page).getByRole('link').first();
  const name = await link.innerText();
  const total = await tile(page, 'Total expected').innerText();

  await link.click();
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Stage', { exact: true }).selectOption('won');
  await page.getByRole('dialog').getByRole('button', { name: /save/i }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Insights' }).click();

  await expect(table(page).getByRole('link', { name })).toHaveCount(0);
  await expect(tile(page, 'Total expected')).not.toHaveText(total);
});

for (const theme of ['Light', 'Dark']) {
  for (const width of [1280, 1440]) {
    test(`in ${theme.toLowerCase()} mode at ${width} px, large amounts stay inside their tiles`, async ({
      page,
      api,
    }) => {
      // A deal worth millions, so the figures are as wide as a small team is likely to see.
      const [organization] = (await (await api.get('/api/organizations')).json()) as { id: number }[];
      await api.post('/api/deals', {
        data: {
          name: 'Huge',
          organization_id: organization.id,
          stage: 'negotiation',
          value: 9_000_000,
          close_date: TODAY,
        },
      });
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/insights');
      await page.getByRole('button', { name: 'Account of Dana Lee' }).click();
      await page.getByRole('radio', { name: theme }).check({ force: true });
      await page.keyboard.press('Escape');
      await page.evaluate(() => document.fonts.ready);

      for (const label of ['Next 6 months', 'Late', 'Later', 'Total expected']) {
        const figure = page.locator('p', { hasText: new RegExp(`^${label}$`) }).locator('xpath=following-sibling::p');
        const [inner, outer] = await figure.evaluate((node) => {
          const tile = node.parentElement!.parentElement!;
          return [node.firstElementChild!.getBoundingClientRect().right, tile.getBoundingClientRect().right];
        });
        expect(inner, label).toBeLessThanOrEqual(outer - 12);
      }
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });
  }
}

test('logging a call on a deal going cold takes it off the list', async ({ page }) => {
  await page.goto('/insights');
  const radar = page.getByRole('table', { name: /going cold/i });
  const link = radar.getByRole('link').first();
  const name = await link.innerText();

  await link.click();
  await page.getByRole('button', { name: 'Log activity' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Description').fill('Called to check in');
  await dialog.getByRole('button', { name: /save|log/i }).click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Insights' }).click();

  await expect(page.getByRole('heading', { name: 'Going cold' })).toBeVisible();
  await expect(radar.getByRole('link', { name })).toHaveCount(0);
});
