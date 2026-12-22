import { expect, test } from './fixtures';

test('the app opens, shows the brand and reaches the backend', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Accountable' })).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Backend connected');

  // The brand fonts ship with the app, so they load without the internet.
  await page.evaluate(() => document.fonts.ready);
  const fontsLoaded = await page.evaluate(() => ({
    sans: document.fonts.check('16px "Instrument Sans Variable"'),
    mono: document.fonts.check('16px "JetBrains Mono Variable"'),
    serif: document.fonts.check('italic 16px "Instrument Serif"'),
  }));
  expect(fontsLoaded).toEqual({ sans: true, mono: true, serif: true });
});
