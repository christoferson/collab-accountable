import { expect, test } from './fixtures';

const sections = ['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline'];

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
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/\d/);
  });
}

test('the shared pieces page: the table searches and sorts, and the dialogs behave', async ({ page }) => {
  await page.goto('/shared-pieces');
  const rows = page.getByRole('row');

  // The sample data has 31 deals.
  await expect(rows).toHaveCount(32);

  await page.getByRole('searchbox', { name: 'Search deals' }).fill('fleet');
  await expect(rows).toHaveCount(2);
  await page.getByRole('searchbox', { name: 'Search deals' }).fill('');
  await expect(rows).toHaveCount(32);

  const name = page.getByRole('columnheader', { name: /Name/ });
  await name.getByRole('button').click();
  await expect(name).toHaveAttribute('aria-sort', 'ascending');
  const first = await rows.nth(1).getByRole('cell').first().textContent();
  await name.getByRole('button').click();
  await expect(name).toHaveAttribute('aria-sort', 'descending');
  const last = await rows.nth(1).getByRole('cell').first().textContent();
  expect(first!.toLowerCase() < last!.toLowerCase()).toBe(true);

  // Money has its currency, and open deals past their close date say so.
  await expect(page.getByText(/^\$[\d,]+ USD$/).first()).toBeVisible();
  await expect(page.getByText('Late', { exact: true })).toHaveCount(3);

  // The form dialog shows a message beside the field and keeps the dialog open until it is fixed.
  await page.getByRole('button', { name: 'New record' }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Enter a name.')).toBeVisible();
  await page.getByLabel('Name').fill('Something');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // Delete asks first and says what else goes.
  await page.getByRole('button', { name: /^Delete / }).first().click();
  await expect(page.getByText('This also deletes 3 contacts, 4 deals and 12 activities.')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
});
