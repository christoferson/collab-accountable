import fs from 'node:fs';
import path from 'node:path';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

// Every screen at the two widths the spec names. The 1440 px ones are compared with the reference images in
// e2e/baseline. `npm run test:e2e:update` replaces those, and the screenshots in docs/screenshots for the sign-off.
const SCREENS = [
  { name: 'dashboard', path: '/', heading: 'Dashboard' },
  { name: 'organizations', path: '/organizations', heading: 'Organizations' },
  { name: 'organization', path: '/organizations/1', heading: 'Northwind Logistics' },
  { name: 'contacts', path: '/contacts', heading: 'Contacts' },
  { name: 'contact', path: '/contacts/1', heading: 'Dana Whitfield' },
  { name: 'deals', path: '/deals', heading: 'Deals' },
  { name: 'deal', path: '/deals/1', heading: 'Site photo archive' },
  { name: 'pipeline', path: '/pipeline', heading: 'Pipeline' },
  { name: 'insights', path: '/insights', heading: 'Insights' },
  { name: 'import', path: '/import', heading: 'Import from HubSpot' },
  { name: 'settings', path: '/settings', heading: 'Company settings' },
];
const WIDTHS = [1280, 1440];
const shots = path.resolve(import.meta.dirname, '..', 'docs', 'screenshots');

/** Written only when the images are being updated, so that an ordinary test run changes no file in the repository. */
async function saveScreenshot(page: Page, name: string) {
  if (test.info().config.updateSnapshots !== 'all') return;
  fs.mkdirSync(shots, { recursive: true });
  await page.screenshot({ path: path.join(shots, `${name}.png`), fullPage: true });
}

for (const width of WIDTHS) {
  for (const screen of SCREENS) {
    test(`${screen.name} fits at ${width} px wide`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(screen.path);
      await expect(page.getByRole('heading', { level: 1, name: screen.heading })).toBeVisible();
      await expect(page.getByText(/^Loading/)).toHaveCount(0);
      await page.evaluate(() => document.fonts.ready);

      // Nothing sticks out sideways. (The pipeline board scrolls inside its own area, not the page.)
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);

      if (width === 1440) {
        await saveScreenshot(page, screen.name);
        // The reference image in e2e/baseline. A change to how a screen looks fails here until the image is updated on purpose.
        await expect(page).toHaveScreenshot(`${screen.name}.png`, { fullPage: true });
      }
    });
  }
}

test.describe('signed out', () => {
  test.use({ signedInAs: null });

  test('the sign-in screen looks as agreed', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);

    await saveScreenshot(page, 'sign-in');
    await expect(page).toHaveScreenshot('sign-in.png', { fullPage: true });
  });
});

test('the app makes no request to the internet, so it works with the network off', async ({ page }) => {
  const outside: string[] = [];
  page.on('request', (request) => {
    const { hostname, protocol } = new URL(request.url());
    if (protocol.startsWith('http') && hostname !== '127.0.0.1' && hostname !== 'localhost')
      outside.push(request.url());
  });
  for (const screen of SCREENS) {
    await page.goto(screen.path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.waitForLoadState('networkidle');
  }
  expect(outside).toEqual([]);
});

test('an unknown address says so and the sidebar still works', async ({ page }) => {
  await page.goto('/nowhere');
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Deals' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeVisible();
});

test.describe('error state', () => {
  test.use({ allowedConsoleErrors: [/500/] });

  test('the backend being down shows an error with a retry, not a blank screen', async ({ page }) => {
    await page.route('**/api/deals', (route) =>
      route.fulfill({ status: 500, json: { message: 'Something went wrong on our side.' } }),
    );
    await page.goto('/deals');
    await expect(page.getByRole('button', { name: /try again|retry/i })).toBeVisible();
    await page.unroute('**/api/deals');
    await page.getByRole('button', { name: /try again|retry/i }).click();
    await expect(page.getByRole('row').nth(1)).toBeVisible();
  });
});

test.describe('breadcrumbs', () => {
  for (const [list, path, heading] of [
    ['Organizations', '/organizations/1', 'Northwind Logistics'],
    ['Contacts', '/contacts/1', 'Dana Whitfield'],
    ['Deals', '/deals/1', 'Site photo archive'],
  ] as const) {
    test(`${path} has a breadcrumb back to ${list}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
      const crumbs = page.getByRole('navigation', { name: 'Breadcrumb' });
      await expect(crumbs.locator('[aria-current="page"]')).toBeVisible();
      await crumbs.getByRole('link', { name: list }).click();
      await expect(page).toHaveURL(new RegExp(`/${list.toLowerCase()}$`));
      await expect(page.getByRole('heading', { level: 1, name: list })).toBeVisible();
    });
  }
});
