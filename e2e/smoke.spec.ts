import { expect, test } from './fixtures';

test('the app opens in the shell, with the brand fonts, and reaches the backend', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await expect(page.getByText('Your sales at a glance.')).toBeVisible();

  // The page can reach the backend through the dev server's proxy.
  const health = await page.request.get('/api/health');
  expect(await health.json()).toEqual({ status: 'ok', database: 'ok' });

  // The brand fonts ship with the app, so they load without the internet. A font only downloads once something
  // uses it, so look at a page that shows money (the number font) as well as the sidebar tagline.
  await page.goto('/shared-pieces');
  await expect(page.getByText(/^\$[\d,]+ USD$/).first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const fontsLoaded = await page.evaluate(() => ({
    sans: document.fonts.check('16px "Instrument Sans Variable"'),
    mono: document.fonts.check('16px "JetBrains Mono Variable"'),
    serif: document.fonts.check('italic 16px "Instrument Serif"'),
  }));
  expect(fontsLoaded).toEqual({ sans: true, mono: true, serif: true });
});
