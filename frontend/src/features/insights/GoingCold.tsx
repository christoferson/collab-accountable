import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { StageChip } from '../../components/Chips';
import { Money } from '../../components/Money';
import { Panel } from '../../components/Panel';
import { EmptyState, ErrorState, LoadingState } from '../../components/States';
import { useGoingCold, type ColdDeal } from './api';

function ColdTable({ deals }: { deals: ColdDeal[] }) {
  return (
    <table className="w-full">
      <caption className="sr-only">Open deals going cold, the most expected revenue first</caption>
      <thead>
        <tr className="text-left text-sm text-ink-2">
          <th className="px-3 py-2 font-medium">Deal</th>
          <th className="px-3 py-2 font-medium">Organization</th>
          <th className="px-3 py-2 font-medium">Stage</th>
          <th className="px-3 py-2 text-right font-medium">Days quiet</th>
          <th className="px-3 py-2 text-right font-medium">Expected</th>
        </tr>
      </thead>
      <tbody>
        {deals.map((deal) => (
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
            <td className="px-3 py-2.5 text-right font-mono">{deal.days_quiet}</td>
            <td className="px-3 py-2.5 text-right">
              <Money amount={deal.expected_revenue} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/** Open deals nobody has touched for a while, so the team knows whom to call. */
export function GoingCold() {
  const cold = useGoingCold();
  const count = cold.data?.cold_after_days;
  const days = count === 1 ? '1 day' : `${count} days`;

  return (
    <Panel>
      <h2 className="text-[17px] font-semibold">Going cold</h2>
      {cold.data && (
        <p className="mt-0.5 mb-4 text-sm text-ink-2">{`Open deals with no activity for ${days} or more`}</p>
      )}
      {cold.isPending && <LoadingState label="Loading the deals going cold" />}
      {cold.isError && (
        <ErrorState
          message={cold.error instanceof ApiError ? cold.error.message : 'Could not load the deals going cold.'}
          onRetry={() => void cold.refetch()}
        />
      )}
      {cold.data &&
        (cold.data.deals.length === 0 ? (
          <EmptyState message={`Nothing is going cold. Every open deal has had activity in the last ${days}.`} />
        ) : (
          <ColdTable deals={cold.data.deals} />
        ))}
    </Panel>
  );
}
