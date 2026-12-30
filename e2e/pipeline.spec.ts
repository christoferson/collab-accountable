import type { Page, APIRequestContext } from '@playwright/test';
import { expect, test } from './fixtures';
import { TODAY } from './today';
import { aboveTop, bottomOf, dragTo, topOf } from './helpers/drag';

const STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'];
const column = (page: Page, name: string) => page.getByRole('region', { name, exact: true });
const card = (page: Page, name: string) => page.getByRole('button', { name: new RegExp(`^${name},`) });

async function cardNames(page: Page, stage: string): Promise<string[]> {
  const labels = await column(page, stage)
    .getByRole('button', { name: /,/ })
    .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label') ?? ''));
  return labels.map((label) => label.slice(0, label.lastIndexOf(', ')));
}

async function dealsFromApi(api: APIRequestContext) {
  return (await (await api.get('/api/deals')).json()) as {
    id: number;
    name: string;
    stage: string;
    position: number;
    probability: number;
    close_date: string;
    value: number;
  }[];
}

test.beforeEach(async ({ page }) => {
  // A tall window, so every card is on screen and a drop never lands outside it.
  await page.setViewportSize({ width: 1440, height: 1600 });
  await page.goto('/pipeline');
  await expect(column(page, 'New')).toBeVisible();
});

test('the board has six columns in order, with each deal as a card and totals on the board and columns', async ({
  page,
  api,
}) => {
  const names = await page.getByRole('region').evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label')));
  expect(names).toEqual(STAGES);

  const deals = await dealsFromApi(api);
  for (const stage of STAGES) {
    const inStage = deals.filter((d) => d.stage === stage.toLowerCase());
    await expect(column(page, stage).getByRole('button', { name: /,/ })).toHaveCount(inStage.length);
    const value = inStage.reduce((sum, d) => sum + d.value, 0);
    await expect(column(page, stage)).toContainText(`$${value.toLocaleString('en-US')} USD`);
  }

  // Open columns show expected revenue, Won and Lost do not.
  await expect(column(page, 'Proposal')).toContainText('Expected');
  await expect(column(page, 'Won')).not.toContainText('Expected');
  await expect(column(page, 'Lost')).not.toContainText('Expected');

  const open = deals.filter((d) => !['won', 'lost'].includes(d.stage));
  const openValue = open.reduce((sum, d) => sum + d.value, 0);
  const expected = Math.floor((open.reduce((sum, d) => sum + d.value * d.probability, 0) + 50) / 100);
  await expect(page.getByText('Open pipeline').locator('..')).toContainText(
    `$${openValue.toLocaleString('en-US')} USD`,
  );
  await expect(page.getByText('Expected revenue').locator('..')).toContainText(
    `$${expected.toLocaleString('en-US')} USD`,
  );
});

test('cards show name, organization, value, probability and close date, and late cards say so', async ({ page }) => {
  const late = card(page, 'Invoice automation');
  await expect(late).toContainText('Northwind Logistics');
  await expect(late).toContainText('$12,400 USD');
  await expect(late).toContainText('20%');
  await expect(late).toContainText('Late');
  await expect(card(page, 'Fleet tracking rollout')).not.toContainText('Late');
  await expect(page.getByText('Late', { exact: true })).toHaveCount(3);
});

test('a card dropped in another column changes stage and probability, adds a timeline entry, and stays after a refresh', async ({
  page,
  api,
}) => {
  await dragTo(page, card(page, 'Warehouse scheduling pilot'), await topOf(card(page, 'Patient reminders add-on')));

  await expect(column(page, 'Qualified').getByRole('button', { name: /^Warehouse scheduling pilot/ })).toBeVisible();
  expect((await cardNames(page, 'Qualified'))[0]).toBe('Warehouse scheduling pilot');
  await expect(card(page, 'Warehouse scheduling pilot')).toContainText('20%');

  await expect
    .poll(async () => (await dealsFromApi(api)).find((d) => d.name === 'Warehouse scheduling pilot')?.stage)
    .toBe('qualified');
  const deal = (await dealsFromApi(api)).find((d) => d.name === 'Warehouse scheduling pilot')!;
  expect(deal.probability).toBe(20);
  expect(deal.position).toBe(0);
  const timeline = await (await api.get(`/api/activities?deal_id=${deal.id}`)).json();
  expect(timeline[0].description).toBe('Moved from New to Qualified');

  await page.reload();
  await expect.poll(async () => (await cardNames(page, 'Qualified'))[0]).toBe('Warehouse scheduling pilot');
  await expect(column(page, 'New').getByRole('button', { name: /^Warehouse/ })).toHaveCount(0);
});

test('a card can be dropped at the top, middle and bottom of another column, and the order is kept after a refresh', async ({
  page,
  api,
}) => {
  const proposal = await cardNames(page, 'Proposal');
  expect(proposal.length).toBe(4);

  await dragTo(page, card(page, 'Warehouse scheduling pilot'), await bottomOf(card(page, proposal[1])));
  await expect(column(page, 'Proposal').getByRole('button', { name: /^Warehouse/ })).toBeVisible();
  const after = await cardNames(page, 'Proposal');
  expect(after).toHaveLength(5);
  expect(after.indexOf('Warehouse scheduling pilot')).toBe(2);

  await expect
    .poll(async () =>
      (await dealsFromApi(api))
        .filter((d) => d.stage === 'proposal')
        .sort((a, b) => a.position - b.position)
        .map((d) => d.name),
    )
    .toEqual(after);
  await page.reload();
  await expect.poll(() => cardNames(page, 'Proposal')).toEqual(after);
});

test('a card can be moved to another place in its own column, changing only the order', async ({ page, api }) => {
  const before = await cardNames(page, 'Proposal');
  const last = before[before.length - 1];
  const probabilityBefore = (await dealsFromApi(api)).find((d) => d.name === last)!.probability;

  await dragTo(page, card(page, last), await aboveTop(card(page, before[0])));

  await expect.poll(() => cardNames(page, 'Proposal')).toEqual([last, ...before.slice(0, -1)]);
  await expect
    .poll(async () =>
      (await dealsFromApi(api))
        .filter((d) => d.stage === 'proposal')
        .sort((a, b) => a.position - b.position)
        .map((d) => d.name),
    )
    .toEqual([last, ...before.slice(0, -1)]);
  expect((await dealsFromApi(api)).find((d) => d.name === last)!.probability).toBe(probabilityBefore);
  const id = (await dealsFromApi(api)).find((d) => d.name === last)!.id;
  expect(await (await api.get(`/api/activities?deal_id=${id}`)).json()).not.toEqual(
    expect.arrayContaining([
      expect.objectContaining({ type: 'stage_change', description: expect.stringMatching(/Proposal to Proposal/) }),
    ]),
  );

  await page.reload();
  await expect.poll(() => cardNames(page, 'Proposal')).toEqual([last, ...before.slice(0, -1)]);
});

test('dropping a late deal on Won sets the close date to today, 100 percent, and it stops being late', async ({
  page,
  api,
}) => {
  await expect(card(page, 'Analytics package')).toContainText('Late');

  await dragTo(page, card(page, 'Analytics package'), await topOf(card(page, 'Dispatch dashboard')));

  await expect(column(page, 'Won').getByRole('button', { name: /^Analytics package/ })).toBeVisible();
  await expect(card(page, 'Analytics package')).not.toContainText('Late');
  await expect(card(page, 'Analytics package')).toContainText('100%');
  await expect
    .poll(async () => (await dealsFromApi(api)).find((d) => d.name === 'Analytics package')?.close_date)
    .toBe(TODAY);
});

test('a card can be dropped into an empty part of a column', async ({ page }) => {
  await dragTo(
    page,
    card(page, 'Warehouse scheduling pilot'),
    await bottomOf(card(page, (await cardNames(page, 'Lost')).at(-1)!)),
  );

  await expect(column(page, 'Lost').getByRole('button', { name: /^Warehouse/ })).toBeVisible();
  await expect(card(page, 'Warehouse scheduling pilot')).toContainText('0%');
});

test('the totals change as the card moves, before the server replies', async ({ page, api }) => {
  await page.route('**/api/deals/*/move', async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 2000));
    await route.continue();
  });
  const openPipeline = page.getByText('Open pipeline').locator('..');
  const before = await openPipeline.textContent();
  const newColumn = await column(page, 'New').textContent();

  await dragTo(page, card(page, 'Warehouse scheduling pilot'), await topOf(card(page, 'Dispatch dashboard')));

  // The request is held for 2 seconds. The board has already changed.
  await expect(column(page, 'Won').getByRole('button', { name: /^Warehouse/ })).toBeVisible({ timeout: 1000 });
  await expect(openPipeline).not.toHaveText(before!, { timeout: 1000 });
  await expect(column(page, 'New')).not.toHaveText(newColumn!, { timeout: 1000 });
  expect((await dealsFromApi(api)).find((d) => d.name === 'Warehouse scheduling pilot')!.stage).toBe('new');

  await expect
    .poll(async () => (await dealsFromApi(api)).find((d) => d.name === 'Warehouse scheduling pilot')?.stage, {
      timeout: 8000,
    })
    .toBe('won');
});

test.describe('a refused move', () => {
  test.use({ allowedConsoleErrors: [/409/] });

  test('a move the server refuses puts the card back and shows an error message', async ({ page }) => {
    await page.route('**/api/deals/*/move', (route) =>
      route.fulfill({
        status: 409,
        contentType: 'application/json',
        body: JSON.stringify({ message: 'That move is not allowed right now.' }),
      }),
    );
    const before = await cardNames(page, 'New');

    await dragTo(page, card(page, 'Warehouse scheduling pilot'), await topOf(card(page, 'Dispatch dashboard')));

    await expect(page.getByRole('alert')).toContainText(
      'Could not move Warehouse scheduling pilot. It has been put back. That move is not allowed right now.',
    );
    await expect.poll(() => cardNames(page, 'New')).toEqual(before);
    await expect(column(page, 'Won').getByRole('button', { name: /^Warehouse/ })).toHaveCount(0);
  });
});

/**
 * Picks up the focused card. The drag library starts listening for the arrow keys on a timer just after, and a key
 * pressed before then is lost, so this waits for a timer set later than the library's.
 */
async function pickUp(page: Page) {
  await page.keyboard.press('Space');
  await expect(page.locator('[id^="DndLiveRegion"]').first()).toContainText('is over');
  await page.evaluate(() => new Promise((resolve) => setTimeout(resolve)));
}

test('a card can be moved with the keyboard, to another column and within a column, with spoken updates', async ({
  page,
  api,
}) => {
  const announcement = page.locator('[id^="DndLiveRegion"]').first();
  await card(page, 'Warehouse scheduling pilot').focus();
  await pickUp(page);
  await expect(announcement).toContainText('Warehouse scheduling pilot is over New');
  await page.keyboard.press('ArrowRight');
  await expect(announcement).toContainText('is over Qualified');
  await page.keyboard.press('ArrowRight');
  await expect(announcement).toContainText('is over Proposal');
  await page.keyboard.press('ArrowLeft');
  await expect(announcement).toContainText('is over Qualified');
  await page.keyboard.press('Space');
  await expect(announcement).toContainText('Dropped Warehouse scheduling pilot in Qualified');

  await expect(column(page, 'Qualified').getByRole('button', { name: /^Warehouse/ })).toBeVisible();
  await expect
    .poll(async () => (await dealsFromApi(api)).find((d) => d.name === 'Warehouse scheduling pilot')?.stage)
    .toBe('qualified');

  // Within a column: pick it up again and move it down one place.
  const before = await cardNames(page, 'Qualified');
  await card(page, 'Warehouse scheduling pilot').focus();
  await pickUp(page);
  await expect(announcement).toContainText('is over Qualified');
  await page.keyboard.press('ArrowDown');
  await expect(announcement).toContainText('at place 2');
  await page.keyboard.press('Space');
  await expect.poll(() => cardNames(page, 'Qualified')).toEqual([before[1], before[0], ...before.slice(2)]);
  await expect
    .poll(async () =>
      (await dealsFromApi(api))
        .filter((d) => d.stage === 'qualified')
        .sort((a, b) => a.position - b.position)
        .map((d) => d.name),
    )
    .toEqual([before[1], before[0], ...before.slice(2)]);
});

test('escape puts a card back where it was', async ({ page, api }) => {
  const before = await cardNames(page, 'New');
  await card(page, 'Warehouse scheduling pilot').focus();
  await pickUp(page);
  await expect(page.locator('[id^="DndLiveRegion"]').first()).toContainText('is over New');
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[id^="DndLiveRegion"]').first()).toContainText('is over Qualified');
  await page.keyboard.press('Escape');
  await expect(page.locator('[id^="DndLiveRegion"]').first()).toContainText('cancelled');

  expect(await cardNames(page, 'New')).toEqual(before);
  expect((await dealsFromApi(api)).find((d) => d.name === 'Warehouse scheduling pilot')!.stage).toBe('new');
});

test('the add button on a column opens the deal form at that stage, and the new deal goes to the top', async ({
  page,
}) => {
  await page.getByRole('button', { name: 'Add a deal to Qualified' }).click();
  const dialog = page.getByRole('dialog', { name: 'New deal' });
  await expect(dialog.getByLabel('Stage', { exact: true })).toHaveValue('qualified');
  await expect(dialog.getByLabel('Stage', { exact: true })).toBeDisabled();
  await expect(dialog.getByLabel('Probability (%)')).toHaveValue('20');

  await dialog.getByLabel('Name').fill('Rooftop survey');
  await dialog.getByLabel('Organization').selectOption({ label: 'Solstice Energy' });
  await dialog.getByLabel('Value (US dollars)').fill('8000');
  await dialog.getByRole('button', { name: 'Add deal' }).click();

  await expect.poll(async () => (await cardNames(page, 'Qualified'))[0]).toBe('Rooftop survey');
  await expect(card(page, 'Rooftop survey')).toContainText('20%');
});

test('clicking a card name opens the deal page, and dragging does not', async ({ page }) => {
  await dragTo(page, card(page, 'Warehouse scheduling pilot'), await topOf(card(page, 'Patient reminders add-on')));
  await expect(page).toHaveURL(/\/pipeline$/);

  await page.getByRole('link', { name: 'Fleet tracking rollout' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Fleet tracking rollout' })).toBeVisible();
});
