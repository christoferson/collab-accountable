import { expect, test } from './fixtures';

const sections = ['Organizations', 'Contacts', 'Deals', 'Pipeline', 'Dashboard'];

test.describe('dark mode', () => {
  test.use({ colorScheme: 'dark' });

  test('a first visit is light, even when the device prefers dark', async ({ page }) => {
    await page.goto('/');

    await expect(page.getByRole('switch', { name: 'Dark mode' })).not.toBeChecked();
    await expect(page.locator('html')).not.toHaveAttribute('data-theme');
  });
});

test('the switch stays on across every section and after a reload, and off again', async ({ page }) => {
  const html = page.locator('html');
  const darkSwitch = page.getByRole('switch', { name: 'Dark mode' });
  await page.goto('/');
  await darkSwitch.click();

  for (const name of sections) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(darkSwitch).toBeChecked();
    await expect(html).toHaveAttribute('data-theme', 'dark');
  }

  await page.reload();
  await expect(darkSwitch).toBeChecked();
  await expect(html).toHaveAttribute('data-theme', 'dark');

  await darkSwitch.click();
  await page.reload();
  await expect(darkSwitch).not.toBeChecked();
  await expect(html).not.toHaveAttribute('data-theme');
});

test.describe('before the app starts', () => {
  test.use({ allowedConsoleErrors: [/ERR_FAILED/] });

  test('a saved dark choice is already applied', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('switch', { name: 'Dark mode' }).click();

    await page.route('**/src/main.tsx*', (route) => route.abort());
    await page.reload();

    await expect(page.getByRole('switch')).toHaveCount(0);
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await expect(page.locator('body')).toHaveCSS('background-color', 'rgb(4, 35, 46)');
  });
});

test('in dark mode, charts and dialogs use the dark colors', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('switch', { name: 'Dark mode' }).click();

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

  await page.getByRole('switch', { name: 'Dark mode' }).click();

  await expect(chip).toHaveCSS('background-color', 'rgb(74, 102, 114)');
});

test('in dark mode, a lifted pipeline card casts a dark shadow', async ({ page }) => {
  await page.goto('/pipeline');
  await page.getByRole('switch', { name: 'Dark mode' }).click();
  const column = page.getByRole('region', { name: 'New' });

  await column.getByRole('button').filter({ hasText: 'Warehouse scheduling pilot' }).focus();
  await page.keyboard.press('Space');

  await expect(page.locator('[class*="shadow-lifted"]')).toHaveCSS('box-shadow', /rgba\(0, 0, 0, 0\.7\)/);
  await page.keyboard.press('Escape');
});
