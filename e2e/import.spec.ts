import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

// Made-up HubSpot exports, as CSV, so that no spreadsheet is committed.
const csv = (name: string, lines: string[]) => ({ name, mimeType: 'text/csv', buffer: Buffer.from(lines.join('\n')) });

const EXPORT = [
  csv('companies.csv', ['Record ID,Company name,Industry', '501,Kite Works,Software']),
  csv('contacts.csv', [
    'Record ID,First Name,Last Name,Email,Associated Company,Associated Company IDs',
    '101,Robin,Vale,robin@example.com,Kite Works,501',
  ]),
  csv('deals.csv', [
    'Record ID,Deal Name,Deal Stage,Amount,Currency,Close Date,Associated Company,Associated Company IDs,Associated Contact IDs',
    '901,Kite pilot,Handshake,18000,USD,2026-09-30 17:00,Kite Works,501,101',
    '902,Kite in euros,Contract Sent,5000,EUR,2026-09-30 17:00,Kite Works,501,101',
  ]),
];

async function previewExport(page: Page) {
  await page.getByLabel('HubSpot export files').setInputFiles(EXPORT);
  await page.getByRole('button', { name: 'Preview' }).click();
  await expect(page.getByRole('button', { name: 'Import', exact: true })).toBeVisible();
}

test('a HubSpot export is previewed, imported once, and shows up on the screens', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.getByRole('button', { name: /^Account of/ }).click();
  await page.getByRole('link', { name: 'Import from HubSpot' }).click();
  await previewExport(page);

  await expect(page.getByRole('row', { name: /Kite in euros/ })).toContainText('Its currency is EUR.');
  const importButton = page.getByRole('button', { name: 'Import', exact: true });
  await expect(importButton).toBeDisabled();
  const overflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(await overflow()).toBeLessThanOrEqual(0);
  // The stage's name reads on one line, with a select no wider than it needs below it.
  const stageName = await page
    .getByText(/^Handshake/)
    .first()
    .boundingBox();
  const stageSelect = await page.getByRole('combobox', { name: 'Stage for Handshake' }).boundingBox();
  expect(stageName!.height).toBeLessThan(30);
  expect(stageSelect!.width).toBeLessThanOrEqual(320);
  expect(stageSelect!.y).toBeGreaterThanOrEqual(stageName!.y + stageName!.height);
  await page.getByRole('combobox', { name: 'Stage for Handshake' }).selectOption({ label: 'Proposal' });
  await importButton.click();
  await expect(page.getByRole('status')).toContainText('Added 1 organization, 1 contact and 1 deal.');

  await page.getByRole('link', { name: 'Pipeline' }).click();
  await expect(
    page.getByRole('region', { name: 'Proposal', exact: true }).getByRole('button', { name: /^Kite pilot,/ }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Organizations' }).click();
  await page.getByRole('link', { name: 'Kite Works' }).click();
  await expect(page.getByRole('link', { name: 'Robin Vale' })).toBeVisible();

  await page.goto('/import');
  await previewExport(page);
  await expect(page.getByText('Everything in these files is already in Accountable or left out.')).toBeVisible();
  await expect(importButton).toBeDisabled();
});

// HubSpot's export names are long, and stage names are whatever a team typed.
test('the preview stays readable with a long file name and long stage names', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/import');
  const longFile = `hubspot-crm-exports-deals-closing-this-quarter-${'x'.repeat(100)}.csv`;
  await page
    .getByLabel('HubSpot export files')
    .setInputFiles([
      csv(longFile, [
        'Deal Name,Deal Stage,Close Date,Associated Company,Currency',
        'Fleet tracking for the northern depots,Handshake,2026-09-30,Northwind Logistics,EUR',
        'One,A very long made-up stage name that our sales team types,2026-09-30,Northwind Logistics,USD',
        'Two,Handshake,2026-09-30,Northwind Logistics,USD',
      ]),
    ]);
  await page.getByRole('button', { name: 'Preview' }).click();

  const row = page.getByRole('row', { name: /Fleet tracking/ });
  const name = await row.getByRole('cell').nth(1).boundingBox();
  expect(name!.width).toBeGreaterThan(200);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  ).toBeLessThanOrEqual(0);

  const selects = await page.getByRole('combobox', { name: /^Stage for / }).all();
  expect(selects).toHaveLength(2);
  const tops = await Promise.all(selects.map(async (select) => (await select.boundingBox())!.y));
  expect(new Set(tops).size).toBe(1);

  const font = (text: string) =>
    page
      .getByText(text, { exact: true })
      .first()
      .evaluate((element) => getComputedStyle(element).fontFamily);
  expect(await font('2')).toContain('JetBrains Mono');
});
