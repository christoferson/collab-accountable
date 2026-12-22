import { Link } from 'react-router-dom';
import { LateChip } from '../../components/Chips';
import { Money } from '../../components/Money';
import { formatDate } from '../../utils/dates';
import { isLate } from '../../utils/late';
import type { Deal } from './api';

/** What a card shows: name, organization, value, probability and close date, with Late on open deals past it. */
export function BoardCard({ deal, today, lifted = false }: { deal: Deal; today: string; lifted?: boolean }) {
  return (
    <div
      className={`flex flex-col gap-1 rounded-card bg-white p-3 shadow-[0_1px_2px_rgb(7_59_76/0.06)] ${
        lifted ? 'rotate-[2.5deg] shadow-[0_14px_30px_rgb(7_59_76/0.22)]' : ''
      }`}
    >
      <Link to={`/deals/${deal.id}`} className="leading-tight font-semibold hover:underline">
        {deal.name}
      </Link>
      <span className="text-[13px] text-ink-2">{deal.organization_name}</span>
      <Money amount={deal.value} className="mt-1.5 text-sm font-semibold" />
      <span className="flex flex-wrap items-center justify-between gap-1.5 text-xs text-ink-2">
        <span className="font-mono">{deal.probability}%</span>
        <span className="flex items-center gap-1.5">
          <span className="font-mono whitespace-nowrap">{formatDate(deal.close_date)}</span>
          {isLate(deal, today) && <LateChip />}
        </span>
      </span>
    </div>
  );
}
