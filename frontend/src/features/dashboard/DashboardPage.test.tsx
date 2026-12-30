import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../api/queryClient';
import { mockApi } from '../../test/mockApi';
import { DashboardPage } from './DashboardPage';
import { user } from '../../test/user';

afterEach(() => vi.unstubAllGlobals());

const item = (id: number, extra = {}) => ({
  id,
  type: 'call',
  contact_id: 1,
  deal_id: null,
  description: `Entry ${id}`,
  occurred_at: '2026-06-10T12:00:00Z',
  follow_up_date: null,
  done: false,
  contact_name: 'Ada Lovelace',
  deal_name: null,
  overdue: false,
  added_by: 'Dana Lee',
  ...extra,
});

const months = ['2026-01', '2026-02', '2026-03', '2026-04', '2026-05', '2026-06'].map((month, i) => ({
  month,
  revenue_won: i * 1000,
  deals_won: i,
}));

const data = (extra = {}) => ({
  summary: {
    open_pipeline_value: 125000,
    expected_revenue: 48500,
    revenue_won_this_month: 7000,
    overdue_follow_ups: 2,
  },
  months,
  funnel: [
    { stage: 'new', value: 200000 },
    { stage: 'qualified', value: 150000 },
    { stage: 'proposal', value: 100000 },
    { stage: 'negotiation', value: 50000 },
    { stage: 'won', value: 20000 },
  ],
  follow_ups: [
    item(1, { description: 'Send contract', follow_up_date: '2026-06-10', overdue: true }),
    item(2, { description: 'Call back', follow_up_date: '2026-06-20' }),
  ],
  recent_activity: [item(3, { description: 'Moved to Won', type: 'stage_change', deal_id: 4, deal_name: 'Big deal' })],
  ...extra,
});

function show() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <DashboardPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('DashboardPage', () => {
  it('shows the four figures with their currency', async () => {
    mockApi({ 'GET /dashboard': data() });
    show();

    expect(await screen.findByText('$125,000 USD')).toBeInTheDocument();
    expect(screen.getByText('$48,500 USD')).toBeInTheDocument();
    expect(screen.getByText('$7,000 USD')).toBeInTheDocument();
    expect(screen.getByTestId('tile-Overdue follow-ups')).toHaveTextContent('2');
  });

  it('gives both charts as tables of the same figures, one row per month', async () => {
    mockApi({ 'GET /dashboard': data() });
    show();

    const revenue = await screen.findByRole('table', { name: 'Revenue won by month' });
    expect(within(revenue).getAllByRole('row')).toHaveLength(7);
    expect(within(revenue).getByText('$5,000 USD')).toBeInTheDocument();
    const deals = screen.getByRole('table', { name: 'Deals won by month' });
    expect(within(deals).getByRole('cell', { name: '5' })).toBeInTheDocument();
  });

  it('shows the funnel with each stage and its value', async () => {
    mockApi({ 'GET /dashboard': data() });
    show();

    const funnel = await screen.findByRole('list', { name: 'Pipeline funnel' });
    const rows = within(funnel).getAllByRole('listitem');
    expect(rows).toHaveLength(5);
    expect(rows[0]).toHaveTextContent('$200,000 USD');
    expect(rows[4]).toHaveTextContent('Won');
  });

  it('groups follow-ups into overdue and the next 14 days', async () => {
    mockApi({ 'GET /dashboard': data() });
    show();

    const overdue = await screen.findByRole('region', { name: 'Overdue' });
    expect(within(overdue).getByText('Send contract')).toBeInTheDocument();
    const upcoming = screen.getByRole('region', { name: 'Coming up' });
    expect(within(upcoming).getByText('Call back')).toBeInTheDocument();
  });

  it('marks a follow-up done and reloads the dashboard', async () => {
    let done = false;
    const calls = mockApi({
      'GET /dashboard': () =>
        done ? data({ follow_ups: [item(2, { description: 'Call back', follow_up_date: '2026-06-20' })] }) : data(),
      'PATCH /activities/1': () => {
        done = true;
        return item(1, { done: true });
      },
    });
    show();

    await user().click(await screen.findByRole('checkbox', { name: 'Mark done: Send contract' }));

    expect(calls.find((c) => c.method === 'PATCH')?.body).toEqual({ done: true });
    await waitFor(() => expect(screen.queryByText('Send contract')).not.toBeInTheDocument());
    expect(screen.getByText('Call back')).toBeInTheDocument();
  });

  it('says so when there is nothing to follow up', async () => {
    mockApi({ 'GET /dashboard': data({ follow_ups: [] }) });
    show();
    expect(await screen.findByText('Nothing to follow up in the next 14 days.')).toBeInTheDocument();
  });

  it('shows recent activity with a link to the deal', async () => {
    mockApi({ 'GET /dashboard': data() });
    show();
    expect(await screen.findByRole('link', { name: 'Big deal' })).toHaveAttribute('href', '/deals/4');
  });

  it('shows an error with a retry', async () => {
    let fail = true;
    mockApi({ 'GET /dashboard': () => (fail ? { status: 500, body: { message: 'Down' } } : data()) });
    show();

    await screen.findByText('Down');
    fail = false;
    await user().click(screen.getByRole('button', { name: /try again|retry/i }));
    expect(await screen.findByText('$125,000 USD')).toBeInTheDocument();
  });
});
