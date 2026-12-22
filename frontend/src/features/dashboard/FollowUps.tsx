import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { useEditActivity } from '../../api/activities';
import { EmptyState } from '../../components/States';
import { formatDate } from '../../utils/dates';
import type { FollowUp } from './api';

function WhoLink({ item }: { item: FollowUp }) {
  if (item.deal_name && item.deal_id !== null) {
    return (
      <Link to={`/deals/${item.deal_id}`} className="font-medium text-cerulean hover:underline">
        {item.deal_name}
      </Link>
    );
  }
  if (item.contact_name && item.contact_id !== null) {
    return (
      <Link to={`/contacts/${item.contact_id}`} className="font-medium text-cerulean hover:underline">
        {item.contact_name}
      </Link>
    );
  }
  return null;
}

function Row({ item }: { item: FollowUp }) {
  const edit = useEditActivity(item.id);
  return (
    <li className="grid grid-cols-[24px_1fr_auto] items-center gap-3 py-3">
      <input
        type="checkbox"
        className="size-[22px] accent-sea-green"
        checked={item.done}
        disabled={edit.isPending}
        onChange={(event) => edit.mutate({ done: event.target.checked })}
        aria-label={`Mark done: ${item.description}`}
      />
      <div className="min-w-0">
        <p className="text-[15px] font-semibold break-words">{item.description}</p>
        <p className="text-sm text-ink-2">
          <WhoLink item={item} />
        </p>
        {edit.error instanceof ApiError && (
          <p role="alert" className="text-sm font-semibold text-raspberry">
            {edit.error.message}
          </p>
        )}
      </div>
      <span className={`text-right font-mono text-sm whitespace-nowrap ${item.overdue ? 'font-semibold text-raspberry' : 'text-ink-2'}`}>
        {formatDate(item.follow_up_date)}
      </span>
    </li>
  );
}

/** Follow-ups not marked done: overdue first, then the next 14 days. Each can be marked done where it stands. */
export function FollowUps({ items }: { items: FollowUp[] }) {
  if (items.length === 0) return <EmptyState message="Nothing to follow up in the next 14 days." />;
  const overdue = items.filter((item) => item.overdue);
  const upcoming = items.filter((item) => !item.overdue);
  return (
    <div className="flex flex-col">
      {overdue.length > 0 && (
        <section aria-label="Overdue">
          <h3 className="mt-1 text-[13px] font-bold tracking-wide text-raspberry uppercase">Overdue</h3>
          <ul>{overdue.map((item) => <Row key={item.id} item={item} />)}</ul>
        </section>
      )}
      {upcoming.length > 0 && (
        <section aria-label="Next 14 days">
          <h3 className="mt-1 text-[13px] font-bold tracking-wide text-ink-2 uppercase">Next 14 days</h3>
          <ul>{upcoming.map((item) => <Row key={item.id} item={item} />)}</ul>
        </section>
      )}
    </div>
  );
}
