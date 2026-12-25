import { ArrowRightLeft, Mail, Phone, StickyNote } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EmptyState } from '../../components/States';
import { formatAgo } from '../../utils/dates';
import type { FollowUp } from './api';

const ICONS = { note: StickyNote, call: Phone, email: Mail, stage_change: ArrowRightLeft } as const;
const TONES = {
  note: 'bg-sea-mist/60',
  call: 'bg-cerulean/15',
  email: 'bg-marigold/25',
  stage_change: 'bg-sea-green/20',
} as const;
const NAMES = { note: 'Note', call: 'Call', email: 'Email', stage_change: 'Stage change' } as const;

/** The 10 latest entries across all records, including stage changes. */
export function RecentActivity({ items }: { items: FollowUp[] }) {
  if (items.length === 0)
    return <EmptyState message="No activity yet. Log a call, email or note on a contact or deal." />;
  return (
    <ul className="gap-x-10 md:columns-2">
      {items.map((item) => {
        const Icon = ICONS[item.type];
        const link =
          item.deal_id !== null && item.deal_name
            ? { to: `/deals/${item.deal_id}`, name: item.deal_name }
            : item.contact_id !== null && item.contact_name
              ? { to: `/contacts/${item.contact_id}`, name: item.contact_name }
              : null;
        return (
          <li key={item.id} className="grid break-inside-avoid grid-cols-[38px_1fr_auto] items-center gap-3 py-2.5">
            <span className={`grid size-[38px] place-items-center rounded-full ${TONES[item.type]}`}>
              <Icon className="size-[18px]" aria-label={NAMES[item.type]} />
            </span>
            <div className="min-w-0">
              <p className="font-semibold break-words">{item.description}</p>
              {link && (
                <p className="text-sm text-ink-2">
                  <Link to={link.to} className="font-medium text-cerulean hover:underline">
                    {link.name}
                  </Link>
                </p>
              )}
            </div>
            <span className="text-right text-[13px] whitespace-nowrap text-ink-2">{formatAgo(item.occurred_at)}</span>
          </li>
        );
      })}
    </ul>
  );
}
