import { differenceInCalendarDays, parseISO } from 'date-fns';
import { Link } from 'react-router-dom';
import { ApiError } from '../../api/client';
import { useEditActivity } from '../../api/activities';
import { EmptyState } from '../../components/States';
import { formatDate } from '../../utils/dates';
import type { FollowUp } from './api';

function WhoLink({ item }: { item: FollowUp }) {
  if (item.deal_name && item.deal_id !== null) {
    return (
      <Link to={`/deals/${item.deal_id}`} className="font-medium text-link hover:underline">
        {item.deal_name}
      </Link>
    );
  }
  if (item.contact_name && item.contact_id !== null) {
    return (
      <Link to={`/contacts/${item.contact_id}`} className="font-medium text-link hover:underline">
        {item.contact_name}
      </Link>
    );
  }
  return null;
}

/** "3 days overdue" in Raspberry, or "Due today", "Tomorrow" and the date for what is coming. */
function DuePill({ item }: { item: FollowUp }) {
  const days = item.follow_up_date ? differenceInCalendarDays(parseISO(item.follow_up_date), new Date()) : 0;
  const text = item.overdue
    ? `${-days} ${-days === 1 ? 'day' : 'days'} overdue`
    : days === 0
      ? 'Due today'
      : days === 1
        ? 'Tomorrow'
        : formatDate(item.follow_up_date);
  const tone = item.overdue ? 'bg-raspberry text-white' : 'bg-page text-ink';
  return <span className={`rounded-full px-3 py-1 text-[13px] font-bold whitespace-nowrap ${tone}`}>{text}</span>;
}

function Row({ item }: { item: FollowUp }) {
  const edit = useEditActivity(item.id);
  return (
    <li className="grid grid-cols-[24px_1fr_auto] items-center gap-3 py-3">
      <input
        type="checkbox"
        className="size-[22px] cursor-pointer appearance-none rounded-full border-2 border-ink-2 bg-page checked:bg-sea-green"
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
          <p role="alert" className="text-sm font-semibold text-danger-text">
            {edit.error.message}
          </p>
        )}
      </div>
      <DuePill item={item} />
    </li>
  );
}

/** Follow-ups not marked done: overdue first, then the next 14 days. Each can be marked done where it stands. */
export function FollowUps({ items }: { items: FollowUp[] }) {
  if (items.length === 0) return <EmptyState message="Nothing to follow up in the next 14 days." />;
  const overdue = items.filter((item) => item.overdue);
  const upcoming = items.filter((item) => !item.overdue);
  return (
    <div className="flex max-h-[420px] flex-col overflow-y-auto pr-1">
      {overdue.length > 0 && (
        <section aria-label="Overdue">
          <h3 className="mt-1 text-[13px] font-bold tracking-wide text-danger-text uppercase">Overdue</h3>
          <ul>
            {overdue.map((item) => (
              <Row key={item.id} item={item} />
            ))}
          </ul>
        </section>
      )}
      {upcoming.length > 0 && (
        <section aria-label="Coming up">
          <h3 className="mt-1 text-[13px] font-bold tracking-wide text-ink-2 uppercase">Coming up</h3>
          <ul>
            {upcoming.map((item) => (
              <Row key={item.id} item={item} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
