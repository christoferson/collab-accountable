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
  });
});
