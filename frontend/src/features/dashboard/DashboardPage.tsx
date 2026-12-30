import { AlarmClock, Target, TrendingUp, Trophy, type LucideIcon } from 'lucide-react';
import { differenceInCalendarDays, format, parse, parseISO } from 'date-fns';
import type { ReactNode } from 'react';
import { ApiError } from '../../api/client';
import { PageHeader, Panel } from '../../components/Panel';
import { ErrorState, LoadingState } from '../../components/States';
import { formatDate, todayIso } from '../../utils/dates';
import { formatMoney } from '../../utils/money';
import { useDashboard } from './api';
import { DealsWonChart, RevenueChart } from './Charts';
import { FollowUps } from './FollowUps';
import { Funnel } from './Funnel';
import { RecentActivity } from './RecentActivity';

function Tile({
  icon: Icon,
  label,
  value,
  note,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  note: string;
  tone: string;
}) {
  return (
    <Panel className="col-span-3 flex flex-col gap-3.5 !p-[22px]">
      <div className="flex items-center gap-3 font-medium text-ink-2">
        <span className={`grid size-10 place-items-center rounded-xl ${tone}`}>
          <Icon className="size-5" aria-hidden />
        </span>
        {label}
      </div>
      <p
        className="font-mono text-[22px] font-semibold tracking-tight min-[1440px]:text-[30px]"
        data-testid={`tile-${label}`}
      >
        {value}
      </p>
      <p className="-mt-2 text-sm text-ink-2">{note}</p>
    </Panel>
  );
}

function wonNote(month: { month: string; deals_won: number } | undefined): string {
  if (!month) return 'Deals closed Won this month';
  const name = format(parse(month.month, 'yyyy-MM', new Date()), 'MMMM');
  return `${month.deals_won} ${month.deals_won === 1 ? 'deal' : 'deals'} won in ${name}`;
}

function overdueNote(followUps: { overdue: boolean; follow_up_date?: string | null }[]): string {
  const dates = followUps
    .filter((item) => item.overdue && item.follow_up_date)
    .map((item) => item.follow_up_date as string)
    .sort();
  if (dates.length === 0) return 'Nothing is overdue';
  const days = differenceInCalendarDays(new Date(), parseISO(dates[0]));
  return `Oldest is ${days} ${days === 1 ? 'day' : 'days'} late`;
}

function Card({
  title,
  subtitle,
  span,
  children,
}: {
  title: string;
  subtitle: string;
  span: string;
  children: ReactNode;
}) {
  return (
    <Panel className={`${span} flex flex-col`}>
      <h2 className="text-[17px] font-semibold">{title}</h2>
      <p className="mt-0.5 mb-4 text-sm text-ink-2">{subtitle}</p>
      {children}
    </Panel>
  );
}

export function DashboardPage() {
  const dashboard = useDashboard();

  return (
    <>
      <PageHeader title="Dashboard" action={<p className="text-ink-2">{formatDate(todayIso())}</p>} />
      {dashboard.isPending && <LoadingState label="Loading the dashboard" />}
      {dashboard.isError && (
        <ErrorState
          message={dashboard.error instanceof ApiError ? dashboard.error.message : 'Could not load the dashboard.'}
          onRetry={() => void dashboard.refetch()}
        />
      )}
      {dashboard.data && (
        <div className="grid grid-cols-12 gap-5">
          <Tile
            icon={Target}
            label="Open pipeline"
            value={formatMoney(dashboard.data.summary.open_pipeline_value)}
            note="Deals from New to Negotiation"
            tone="bg-sea-green text-midnight"
          />
          <Tile
            icon={TrendingUp}
            label="Expected revenue"
            value={formatMoney(dashboard.data.summary.expected_revenue)}
            note="Value times probability, open deals"
            tone="bg-marigold text-midnight"
          />
          <Tile
            icon={Trophy}
            label="Won this month"
            value={formatMoney(dashboard.data.summary.revenue_won_this_month)}
            note={wonNote(dashboard.data.months.at(-1))}
            tone="bg-coral text-midnight"
          />
          <Tile
            icon={AlarmClock}
            label="Overdue follow-ups"
            value={String(dashboard.data.summary.overdue_follow_ups)}
            note={overdueNote(dashboard.data.follow_ups)}
            tone="bg-raspberry text-white"
          />

          <Card title="Revenue won by month" subtitle="Last 6 months, in US dollars" span="col-span-7">
            <RevenueChart months={dashboard.data.months} />
          </Card>
          <Card title="Deals won by month" subtitle="Last 6 months, number of deals" span="col-span-5">
            <DealsWonChart months={dashboard.data.months} />
          </Card>

          <Card
            title="Pipeline funnel"
            subtitle="Value of deals at each stage or later, Lost deals left out"
            span="col-span-7"
          >
            <Funnel steps={dashboard.data.funnel} />
          </Card>
          <Card title="Follow-ups" subtitle="Overdue first, then the next 14 days" span="col-span-5">
            <FollowUps items={dashboard.data.follow_ups} />
          </Card>

          <Card
            title="Recent activity"
            subtitle="The 10 latest notes, calls, emails and stage changes"
            span="col-span-12"
          >
            <RecentActivity items={dashboard.data.recent_activity} />
          </Card>
        </div>
      )}
    </>
  );
}
