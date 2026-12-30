import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

const sections = ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Insights', 'Dashboard'];

const openMenu = (page: Page) => page.getByRole('button', { name: 'Account of Dana Lee' }).click();

/** Picks a theme in the menu under the initials, then closes the menu so it covers nothing. */
async function choose(page: Page, theme: 'Light' | 'Dark' | 'System') {
  await openMenu(page);
  await page.getByRole('radio', { name: theme }).check({ force: true });
  await page.keyboard.press('Escape');
}

const background = (page: Page) => page.locator('body');
const LIGHT = 'rgb(240, 244, 245)';
const DARK = 'rgb(4, 35, 46)';

test.describe('on a dark device', () => {
  test.use({ colorScheme: 'dark' });

  test('a first visit is light', async ({ page }) => {
    await page.goto('/');

    await expect(background(page)).toHaveCSS('background-color', LIGHT);
    await openMenu(page);
    await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked();
  });
});

for (const [theme, colour] of [
  ['Dark', DARK],
  ['Light', LIGHT],
  ['System', DARK],
] as const) {
  test.describe(`the ${theme} choice on a dark device`, () => {
    test.use({ colorScheme: 'dark' });

    test('holds on every section and after a reload', async ({ page }) => {
      await page.goto('/');
      await choose(page, theme);

      for (const name of sections) {
        await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();
        await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
        await expect(background(page)).toHaveCSS('background-color', colour);
      }

      await page.reload();
      await expect(background(page)).toHaveCSS('background-color', colour);
      await openMenu(page);
      await expect(page.getByRole('radio', { name: theme })).toBeChecked();
    });
  });
}

test('System changes with the device while the app is open', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await choose(page, 'System');
  await expect(background(page)).toHaveCSS('background-color', LIGHT);

  await page.emulateMedia({ colorScheme: 'dark' });
  await expect(background(page)).toHaveCSS('background-color', DARK);
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(background(page)).toHaveCSS('background-color', LIGHT);
});

test('the choice survives signing out, and the sign-in screen follows it', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Dark');

  await openMenu(page);
  await page.getByRole('button', { name: 'Sign out' }).click();

  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expect(background(page)).toHaveCSS('background-color', DARK);
});

test('the menu under the initials looks as agreed', async ({ page }) => {
  await page.goto('/');
  await openMenu(page);
  await page.evaluate(() => document.fonts.ready);

  await expect(page.getByRole('group', { name: 'Account' })).toHaveScreenshot('menu.png');
});

for (const [saved, colorScheme] of [
  ['Dark', 'light'],
  ['System', 'dark'],
] as const) {
  test.describe(`before the app starts, with ${saved} saved`, () => {
    test.use({ colorScheme, allowedConsoleErrors: [/ERR_FAILED/] });

    test('the page is already dark', async ({ page }) => {
      await page.goto('/');
      await choose(page, saved);

      await page.route('**/assets/*.js', (route) => route.abort());
      await page.reload();

      await expect(page.getByRole('navigation')).toHaveCount(0);
      await expect(background(page)).toHaveCSS('background-color', DARK);
    });
  });
}

test('in dark mode, charts and dialogs use the dark colors', async ({ page }) => {
  await page.goto('/');
  await choose(page, 'Dark');

  await expect(page.locator('html')).toHaveCSS('color-scheme', 'dark');
  await expect(page.locator('.recharts-cartesian-grid-horizontal line').first()).toHaveCSS('stroke', 'rgb(28, 47, 54)');
  await page.locator('.recharts-bar-rectangle').last().hover();
  await expect(page.getByText('3 deals won', { exact: true }).locator('..')).toHaveCSS(
    'background-color',
    'rgb(23, 64, 79)',
  );

  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Deals' }).click();
  await page.getByRole('button', { name: 'New deal' }).click();
  await expect(page.getByRole('dialog')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
});

test('the Lost chip is Midnight in light mode and slate grey in dark mode', async ({ page }) => {
  await page.goto('/pipeline');
  const chip = page.getByRole('region', { name: 'Lost' }).getByText('Lost', { exact: true });
  await expect(chip).toHaveCSS('background-color', 'rgb(7, 59, 76)');

  await choose(page, 'Dark');

  await expect(chip).toHaveCSS('background-color', 'rgb(74, 102, 114)');
});

test('in dark mode, a lifted pipeline card casts a dark shadow', async ({ page }) => {
  await page.goto('/pipeline');
  await choose(page, 'Dark');
  const column = page.getByRole('region', { name: 'New' });

  await column.getByRole('button').filter({ hasText: 'Warehouse scheduling pilot' }).focus();
  await page.keyboard.press('Space');

  await expect(page.locator('[class*="shadow-lifted"]')).toHaveCSS('box-shadow', /rgba\(0, 0, 0, 0\.7\)/);
  await page.keyboard.press('Escape');
});
