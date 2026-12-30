import { AlarmClock, CalendarClock, CalendarRange, TrendingUp } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { longMonth } from '../../components/chartParts';
import { StageChip } from '../../components/Chips';
import { Money } from '../../components/Money';
import { PageHeader, Panel } from '../../components/Panel';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { StatRow, StatTile } from '../../components/StatTiles';
import { formatDate } from '../../utils/dates';
import { useForecast, type Forecast, type ForecastDeal } from './api';
import { ForecastChart } from './ForecastChart';
import { GoingCold } from './GoingCold';

interface Group {
  title: string;
  expected_revenue: number;
  deals: ForecastDeal[];
}

/** Late, each month and Later, leaving out the ones with no deals. */
function groupsWithDeals({ late, months, later }: Forecast): Group[] {
  const all: Group[] = [
    { title: 'Late', ...late },
    ...months.map((month) => ({ title: longMonth(month.month), ...month })),
    { title: 'Later', ...later },
  ];
  return all.filter((group) => group.deals.length > 0);
}

function DealsTable({ groups }: { groups: Group[] }) {
  return (
    <table className="w-full">
      <caption className="sr-only">Open deals by when they are due to close</caption>
      <thead>
        <tr className="text-left text-sm text-ink-2">
          <th className="px-3 py-2 font-medium">Deal</th>
          <th className="px-3 py-2 font-medium">Organization</th>
          <th className="px-3 py-2 font-medium">Stage</th>
          <th className="px-3 py-2 font-medium">Close date</th>
          <th className="px-3 py-2 text-right font-medium">Value</th>
          <th className="px-3 py-2 text-right font-medium">Probability</th>
        </tr>
      </thead>
      {groups.map((group) => (
        <tbody key={group.title}>
          <tr>
            <th colSpan={6} scope="rowgroup" className="px-3 pt-5 pb-2 text-left text-[15px] font-semibold">
              {group.title}
              <span className="ml-3 font-normal text-ink-2">
                Expected <Money amount={group.expected_revenue} />
              </span>
            </th>
          </tr>
          {group.deals.map((deal) => (
            <tr key={deal.id} className="hover:bg-hover">
              <td className="px-3 py-2.5">
                <Link to={`/deals/${deal.id}`} className="font-medium text-link hover:underline">
                  {deal.name}
                </Link>
              </td>
              <td className="px-3 py-2.5">{deal.organization_name}</td>
              <td className="px-3 py-2.5">
                <StageChip stage={deal.stage} />
              </td>
              <td className="px-3 py-2.5 font-mono whitespace-nowrap">{formatDate(deal.close_date)}</td>
              <td className="px-3 py-2.5 text-right">
                <Money amount={deal.value} />
              </td>
              <td className="px-3 py-2.5 text-right font-mono">{deal.probability}%</td>
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

function ForecastView({ forecast }: { forecast: Forecast }) {
  const groups = groupsWithDeals(forecast);
  return (
    <>
      {/* Money in full needs wide tiles: four across only where each has room. */}
      <StatRow columns="grid-cols-2 min-[1600px]:grid-cols-4">
        <StatTile icon={CalendarRange} tone="bg-sea-green text-midnight" label="Next 6 months">
          <Money amount={forecast.six_months} />
        </StatTile>
        <StatTile icon={AlarmClock} tone="bg-raspberry text-white" label="Late">
          <Money amount={forecast.late.expected_revenue} />
        </StatTile>
        <StatTile icon={CalendarClock} tone="bg-coral text-midnight" label="Later">
          <Money amount={forecast.later.expected_revenue} />
        </StatTile>
        <StatTile icon={TrendingUp} tone="bg-marigold text-midnight" label="Total expected">
          <Money amount={forecast.total} />
        </StatTile>
      </StatRow>
      <div className="flex flex-col gap-5">
        <Panel>
          <h2 className="text-[17px] font-semibold">Expected revenue by month</h2>
          <p className="mt-0.5 mb-4 text-sm text-ink-2">Open deals by close date, value times probability</p>
          <ForecastChart months={forecast.months} />
        </Panel>
        <GoingCold />
        <Panel>
          <h2 className="text-[17px] font-semibold">Deals in the forecast</h2>
          {groups.length === 0 ? (
            <EmptyState message="No open deals to forecast. Add a deal from the Deals page." />
          ) : (
            <DealsTable groups={groups} />
          )}
        </Panel>
      </div>
    </>
  );
}

export function InsightsPage() {
  const forecast = useForecast();

  return (
    <>
      <PageHeader title="Insights" subtitle="When the revenue in the pipeline is likely to arrive" />
      {forecast.isPending && <LoadingState label="Loading the forecast" />}
      {forecast.isError && (
        <ErrorState
          message={forecast.error instanceof ApiError ? forecast.error.message : 'Could not load the forecast.'}
          onRetry={() => void forecast.refetch()}
        />
      )}
      {forecast.data && <ForecastView forecast={forecast.data} />}
    </>
  );
}
