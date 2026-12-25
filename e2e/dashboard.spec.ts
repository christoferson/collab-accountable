import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

type Dashboard = {
  summary: {
    open_pipeline_value: number;
    expected_revenue: number;
    revenue_won_this_month: number;
    overdue_follow_ups: number;
  };
  months: { month: string; revenue_won: number; deals_won: number }[];
  funnel: { stage: string; value: number }[];
  follow_ups: { id: number; description: string; overdue: boolean }[];
  recent_activity: unknown[];
};

const usd = (n: number) => `$${n.toLocaleString('en-US')} USD`;
const tile = (page: Page, label: string) => page.getByTestId(`tile-${label}`);

async function fromApi(page: Page): Promise<Dashboard> {
  return (await (await page.request.get('/api/dashboard')).json()) as Dashboard;
}

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  await expect(tile(page, 'Open pipeline')).toBeVisible();
});

test('the four figures match the data', async ({ page }) => {
  const { summary } = await fromApi(page);
  await expect(tile(page, 'Open pipeline')).toHaveText(usd(summary.open_pipeline_value));
  await expect(tile(page, 'Expected revenue')).toHaveText(usd(summary.expected_revenue));
  await expect(tile(page, 'Won this month')).toHaveText(usd(summary.revenue_won_this_month));
  await expect(tile(page, 'Overdue follow-ups')).toHaveText(String(summary.overdue_follow_ups));
});

test('both charts have data in each of the 6 months, and the funnel has five stages', async ({ page }) => {
  const { months, funnel } = await fromApi(page);
  expect(months).toHaveLength(6);
  expect(months.every((m) => m.revenue_won > 0 && m.deals_won > 0)).toBe(true);

  const revenue = page.getByRole('table', { name: 'Revenue won by month' });
  await expect(revenue.getByRole('row')).toHaveCount(7);
  await expect(revenue).toContainText(usd(months[5].revenue_won));
  await expect(page.getByRole('table', { name: 'Deals won by month' }).getByRole('row')).toHaveCount(7);

  // The drawn charts are there, not just the tables.
  await expect(page.locator('.recharts-line-curve')).toBeVisible();
  await expect(page.locator('.recharts-bar-rectangle')).toHaveCount(6);
  await expect(page.getByRole('list', { name: 'Pipeline funnel' }).getByRole('listitem')).toHaveCount(funnel.length);
});

test('hovering a point on the line shows the exact figure', async ({ page }) => {
  const { months } = await fromApi(page);
  await page.locator('.recharts-line-dots circle').last().hover();
  await expect(page.locator('.recharts-tooltip-wrapper').first()).toContainText(usd(months[5].revenue_won));
});

test('a follow-up can be marked done from the dashboard', async ({ page }) => {
  const before = await fromApi(page);
  const first = before.follow_ups[0];
  await page.getByRole('checkbox', { name: `Mark done: ${first.description}` }).click();

  await expect(page.getByRole('checkbox', { name: `Mark done: ${first.description}` })).toHaveCount(0);
  const after = await fromApi(page);
  expect(after.follow_ups.some((f) => f.id === first.id)).toBe(false);
  if (first.overdue)
    await expect(tile(page, 'Overdue follow-ups')).toHaveText(String(before.summary.overdue_follow_ups - 1));
});

test('moving a deal to Won changes the figures', async ({ page }) => {
  const before = await fromApi(page);
  const deals = (await (await page.request.get('/api/deals')).json()) as { id: number; stage: string; value: number }[];
  const open = deals.find((d) => d.stage === 'proposal')!;
  const res = await page.request.post(`/api/deals/${open.id}/move`, { data: { stage: 'won', index: 0 } });
  expect(res.ok()).toBe(true);

  await page.reload();
  await expect(tile(page, 'Won this month')).toHaveText(usd(before.summary.revenue_won_this_month + open.value));
  await expect(tile(page, 'Open pipeline')).toHaveText(usd(before.summary.open_pipeline_value - open.value));
});
