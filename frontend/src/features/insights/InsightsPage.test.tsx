import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeChartSize } from '../../test/fakeLayout';
import { mockApi } from '../../test/mockApi';
import { openApp } from '../../test/recordFixtures';
import { user } from '../../test/user';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const deal = (id: number, name: string, close_date: string) => ({
  id,
  name,
  organization_name: 'Acme',
  stage: 'proposal',
  value: 10000,
  probability: 45,
  close_date,
});

const nothing = { expected_revenue: 0, deals: [] };
const forecast = (extra = {}) => ({
  total: 13000,
  six_months: 7000,
  late: { expected_revenue: 4500, deals: [deal(1, 'Overdue one', '2026-06-01')] },
  months: ['06', '07', '08', '09', '10', '11'].map((month) => ({
    month: `2026-${month}`,
    ...(month === '07' ? { expected_revenue: 7000, deals: [deal(2, 'July one', '2026-07-03')] } : nothing),
  })),
  later: { expected_revenue: 1500, deals: [deal(3, 'Far one', '2027-02-01')] },
  ...extra,
});

describe('insights', () => {
  it('shows the figures, and the deals behind them without empty groups', async () => {
    mockApi({ 'GET /insights/forecast': forecast() });
    openApp('/insights');

    const table = await screen.findByRole('table', { name: 'Open deals by when they are due to close' });
    const groups = within(table)
      .getAllByRole('rowheader')
      .map((header) => header.textContent);
    expect(groups).toEqual(['LateExpected $4,500 USD', 'July 2026Expected $7,000 USD', 'LaterExpected $1,500 USD']);
    expect(within(table).getByRole('link', { name: 'July one' })).toHaveAttribute('href', '/deals/2');
    // "Late" and "Later" are also group headings, so only the paragraphs are the tiles' labels.
    const tile = (label: string) => screen.getByText(label, { selector: 'p' }).nextSibling;
    expect(tile('Next 6 months')).toHaveTextContent('$7,000 USD');
    expect(tile('Late')).toHaveTextContent('$4,500 USD');
    expect(tile('Later')).toHaveTextContent('$1,500 USD');
    expect(tile('Total expected')).toHaveTextContent('$13,000 USD');
  });

  it('lists all six months for screen readers, with zero for a month with no deals', async () => {
    mockApi({ 'GET /insights/forecast': forecast() });
    openApp('/insights');

    const months = await screen.findByRole('table', { name: 'Expected revenue by month' });

    expect(within(months).getAllByRole('row')).toHaveLength(7);
    expect(within(months).getByRole('row', { name: 'June 2026 $0 USD' })).toBeInTheDocument();
  });

  it('marks a month with no deals as $0 on the chart', async () => {
    fakeChartSize();
    mockApi({ 'GET /insights/forecast': forecast() });
    openApp('/insights');

    const chart = await screen.findByRole('img', { name: /expected revenue each month/i });

    // Five months have no deals. The sixth "$0" is the foot of the axis.
    expect(within(chart).getAllByText('$0')).toHaveLength(6);
  });

  it('says so when there is nothing to forecast', async () => {
    const empty = forecast({
      total: 0,
      six_months: 0,
      late: nothing,
      later: nothing,
      months: forecast().months.map((m) => ({ ...m, ...nothing })),
    });
    mockApi({ 'GET /insights/forecast': empty });
    openApp('/insights');

    expect(await screen.findByText(/No open deals to forecast/)).toBeInTheDocument();
  });

  it('says why it could not load, and tries again', async () => {
    let attempts = 0;
    mockApi({
      'GET /insights/forecast': () =>
        ++attempts === 1 ? { status: 500, body: { message: 'Server broke.' } } : forecast(),
    });
    openApp('/insights');
    await screen.findByText('Server broke.');

    await user().click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name: 'July one' })).toBeInTheDocument();
  });
});
