import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

function inDays(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const timeline = (page: Page) => page.getByRole('heading', { name: 'Timeline' }).locator('xpath=ancestor::section[1]');

test('log an activity with a follow-up, mark it done, edit it and delete it', async ({ page }) => {
  await page.goto('/contacts/1');
  const panel = timeline(page);
  await expect(page.getByRole('heading', { level: 1, name: 'Dana Whitfield' })).toBeVisible();

  // The form checks itself first.
  await panel.getByRole('button', { name: 'Log activity' }).click();
  const dialog = page.getByRole('dialog', { name: 'Log activity' });
  await dialog.getByRole('button', { name: 'Log activity' }).click();
  await expect(dialog.getByText('Enter a description.')).toBeVisible();

  await dialog.getByLabel('Type').selectOption('email');
  await dialog.getByLabel('Description').fill('Sent over the renewal quote');
  await dialog.getByLabel('Follow up by (optional)').fill(inDays(5));
  await dialog.getByRole('button', { name: 'Log activity' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // It is the newest entry, with its follow-up.
  const first = panel.getByRole('listitem').first();
  await expect(first).toContainText('Sent over the renewal quote');
  await expect(first.getByRole('img', { name: 'Email', exact: true })).toBeVisible();
  await expect(first).toContainText('Follow up by');

  // Mark done.
  await first.getByRole('checkbox', { name: /Mark done/ }).click();
  await expect(first).toContainText('Done, was due');
  await page.reload();
  await expect(timeline(page).getByRole('listitem').first().getByRole('checkbox')).toBeChecked();

  // Edit.
  await page.getByRole('button', { name: 'Edit email: Sent over the renewal quote' }).click();
  await expect(page.getByLabel('Description')).toHaveValue('Sent over the renewal quote');
  await page.getByLabel('Description').fill('Sent the quote and the contract');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(timeline(page).getByRole('listitem').first()).toContainText('Sent the quote and the contract');

  // Delete asks first.
  await page.getByRole('button', { name: 'Delete email: Sent the quote and the contract' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByText('Sent the quote and the contract')).toBeVisible();
  await page.getByRole('button', { name: 'Delete email: Sent the quote and the contract' }).click();
  await page.getByRole('button', { name: 'Delete email', exact: true }).click();
  await expect(page.getByText('Sent the quote and the contract')).toHaveCount(0);
  await page.reload();
  await expect(page.getByText('Sent the quote and the contract')).toHaveCount(0);
});

test('an overdue follow-up is marked as overdue', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Invoice automation' }).click();

  await expect(timeline(page)).toContainText('Overdue, was due');
});

test('changing a deal\'s stage by editing it adds an entry that can not be edited or deleted', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Fleet tracking rollout' }).click();
  const panel = timeline(page);
  await expect(panel).toContainText('Moved from Qualified to Proposal');

  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Stage', { exact: true }).selectOption('negotiation');
  await page.getByRole('button', { name: 'Save changes' }).click();

  const newest = panel.getByRole('listitem').first();
  await expect(newest).toContainText('Moved from Proposal to Negotiation');
  await expect(newest.getByRole('button')).toHaveCount(0);
  await expect(page.getByText('70%')).toBeVisible();
  await page.reload();
  await expect(timeline(page).getByRole('listitem').first()).toContainText('Moved from Proposal to Negotiation');
});

test("a contact's timeline also shows the entries of the deals they are main contact on", async ({ page }) => {
  await page.goto('/contacts');
  await page.getByRole('link', { name: 'Marcus Odell' }).click();
  const panel = timeline(page);

  await expect(panel).toContainText('Moved from Qualified to Proposal'); // an entry on Fleet tracking rollout
  await expect(panel.getByRole('link', { name: 'Fleet tracking rollout' }).first()).toBeVisible();
  await panel.getByRole('link', { name: 'Fleet tracking rollout' }).first().click();
  await expect(page.getByRole('heading', { level: 1, name: 'Fleet tracking rollout' })).toBeVisible();
});

test('timelines list the newest entry first', async ({ page }) => {
  await page.goto('/contacts/1');
  const entries = await (await page.request.get('/api/activities?contact_id=1')).json();
  const expected = entries.map((entry: { description: string }) => entry.description);

  await expect(timeline(page).getByRole('listitem')).toHaveCount(expected.length);
  const shown = await timeline(page).getByRole('listitem').locator('p.font-semibold').allTextContents();

  expect(shown).toEqual(expected);
  const times = entries.map((entry: { occurred_at: string }) => entry.occurred_at);
  expect([...times].sort().reverse()).toEqual(times);
});

test('log an activity on a deal', async ({ page }) => {
  await page.goto('/deals');
  await page.getByRole('link', { name: 'Clinic booking system' }).click();

  await timeline(page).getByRole('button', { name: 'Log activity' }).click();
  await page.getByLabel('Type').selectOption('note');
  await page.getByLabel('Description').fill('Board approved the budget');
  await page.getByRole('button', { name: 'Log activity' }).last().click();

  await expect(timeline(page).getByRole('listitem').first()).toContainText('Board approved the budget');
});
