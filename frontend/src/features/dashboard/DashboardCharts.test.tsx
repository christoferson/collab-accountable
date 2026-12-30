import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { addDays, format } from 'date-fns';
import type { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../api/queryClient';
import { fakeChartSize } from '../../test/fakeLayout';
import { mockApi } from '../../test/mockApi';
import { DealsWonChart, RevenueChart } from './Charts';
import { FollowUps } from './FollowUps';
import { Funnel } from './Funnel';
import { RecentActivity } from './RecentActivity';
import { user } from '../../test/user';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const show = (content: ReactNode) =>
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>{content}</MemoryRouter>
    </QueryClientProvider>,
  );

const entry = (id: number, extra = {}) => ({
  id,
  type: 'note' as const,
  contact_id: null as number | null,
  contact_name: null as string | null,
  deal_id: null as number | null,
  deal_name: null as string | null,
  description: `Entry ${id}`,
  occurred_at: '2026-01-10T12:00:00Z',
  follow_up_date: null as string | null,
  done: false,
  overdue: false,
  added_by: 'Dana Lee',
  ...extra,
});

const inDays = (days: number) => format(addDays(new Date(), days), 'yyyy-MM-dd');

describe('dashboard charts', () => {
  const months = [
    { month: '2026-01', revenue_won: 500, deals_won: 1 },
    { month: '2026-02', revenue_won: 40000, deals_won: 2 },
    { month: '2026-03', revenue_won: 2500000, deals_won: 0 },
  ];

  it('labels the revenue axis in short amounts', () => {
    fakeChartSize();
    show(<RevenueChart months={months} />);

    const chart = screen.getByRole('img', { name: /revenue won each month/i });
    expect(chart).toHaveTextContent('$0');
    expect(chart).toHaveTextContent(/\$\d+(\.\d)?m/);
    expect(chart).toHaveTextContent('Feb');
  });

  it('shows the exact revenue of the month under the pointer', async () => {
    fakeChartSize();
    show(<RevenueChart months={months} />);

    const surface = screen.getByRole('img', { name: /revenue/i }).querySelector('.recharts-wrapper')!;
    fireEvent.mouseMove(surface, { clientX: 70, clientY: 100 });

    expect(await screen.findByText('January 2026', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('$500 USD', { selector: 'p' })).toBeInTheDocument();
  });

  it.each([
    [70, '1 deal won'],
    [300, '2 deals won'],
  ])('says how many deals were won in the month at %i px', async (clientX, text) => {
    fakeChartSize();
    show(<DealsWonChart months={months} />);

    const surface = screen.getByRole('img', { name: /deals won/i }).querySelector('.recharts-wrapper')!;
    fireEvent.mouseMove(surface, { clientX, clientY: 100 });

    expect(await screen.findByText(text)).toBeInTheDocument();
  });
});

describe('funnel', () => {
  it('draws no bar for a stage worth nothing and keeps a small one visible', () => {
    show(
      <Funnel
        steps={[
          { stage: 'new', value: 100000 },
          { stage: 'qualified', value: 100 },
          { stage: 'proposal', value: 0 },
        ]}
      />,
    );

    const widths = screen.getAllByRole('listitem').map((row) => row.querySelector<HTMLElement>('[style]')?.style.width);
    expect(widths).toEqual(['100%', '6%', '0%']);
  });
});

describe('follow-ups', () => {
  it('words the due date as today, tomorrow, a date or days overdue', () => {
    show(
      <FollowUps
        items={[
          entry(1, { follow_up_date: inDays(-1), overdue: true }),
          entry(2, { follow_up_date: inDays(-3), overdue: true }),
          entry(3, { follow_up_date: inDays(0) }),
          entry(4, { follow_up_date: inDays(1) }),
          entry(5, { follow_up_date: inDays(5), contact_id: 7, contact_name: 'Ada Lovelace' }),
          entry(6, { deal_id: 9, deal_name: 'Big deal' }),
        ]}
      />,
    );

    expect(screen.getByText('1 day overdue')).toBeInTheDocument();
    expect(screen.getByText('3 days overdue')).toBeInTheDocument();
    expect(screen.getAllByText('Due today')).toHaveLength(2);
    expect(screen.getByText('Tomorrow')).toBeInTheDocument();
    expect(screen.getByText(format(addDays(new Date(), 5), 'd MMM yyyy'))).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/contacts/7');
    expect(screen.getByRole('link', { name: 'Big deal' })).toHaveAttribute('href', '/deals/9');
  });

  it('says why when marking one done is refused', async () => {
    mockApi({ 'PATCH /activities/1': { status: 409, body: { message: 'Already removed.' } } });
    show(<FollowUps items={[entry(1)]} />);

    await user().click(screen.getByRole('checkbox', { name: 'Mark done: Entry 1' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Already removed.');
  });
});

describe('recent activity', () => {
  it('links an entry to its contact when it has no deal', () => {
    show(<RecentActivity items={[entry(1, { contact_id: 7, contact_name: 'Ada Lovelace' }), entry(2)]} />);

    expect(screen.getByRole('link', { name: 'Ada Lovelace' })).toHaveAttribute('href', '/contacts/7');
    expect(screen.getAllByRole('link')).toHaveLength(1);
  });

  it('invites a first entry when there is none', () => {
    show(<RecentActivity items={[]} />);

    expect(screen.getByText(/No activity yet/)).toBeInTheDocument();
  });
});
