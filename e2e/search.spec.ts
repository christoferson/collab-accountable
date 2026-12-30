import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const box = (page: Page) => page.getByRole('combobox', { name: 'Search everything' });

for (const [kind, typed, name, address] of [
  ['an organization', 'BLUEB', 'Bluebird Health', /\/organizations\/\d+$/],
  ['a contact', 'whitf', 'Dana Whitfield', /\/contacts\/\d+$/],
  ['a deal', 'photo arch', 'Site photo archive', /\/deals\/\d+$/],
] as const) {
  test(`search finds ${kind} by part of its name and opens it`, async ({ page }) => {
    await page.goto('/');
    await box(page).fill(typed);

    await page.getByRole('option', { name: new RegExp(`^${name}`) }).click();

    await expect(page).toHaveURL(address);
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(box(page)).toHaveValue('');
  });
}

test('a long list scrolls, keeps the chosen match in view and looks as agreed', async ({ page }) => {
  await page.goto('/');
  await box(page).fill('a');
  const list = page.getByRole('listbox');
  await expect(list).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await expect(list).toHaveScreenshot('search.png');

  await page.keyboard.press('ArrowUp');

  await expect(list.getByRole('option', { selected: true })).toBeInViewport({ ratio: 1 });
  expect(await list.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
});
