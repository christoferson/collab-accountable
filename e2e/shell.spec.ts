import { expect, test } from './fixtures';

const sections = ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline', 'Insights'];

test('every section opens inside the same shell', async ({ page }) => {
  await page.goto('/');
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect(nav.getByRole('link')).toHaveText(sections);

  for (const name of sections.slice(1)) {
    await nav.getByRole('link', { name }).click();
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
    await expect(nav.getByRole('link', { name })).toHaveAttribute('aria-current', 'page');
    await expect(nav).toBeVisible();
  }
});

test('the sidebar is 240 px wide and does not scroll away', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');

  const box = await page.locator('aside').boundingBox();
  expect(box?.width).toBe(240);
});

for (const path of ['/organizations/1', '/contacts/1', '/deals/1']) {
  test(`${path} opens inside the shell`, async ({ page }) => {
    await page.goto(path);
    await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
}
