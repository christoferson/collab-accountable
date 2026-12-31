import { buttonClass } from '../../components/States';
import type { Card } from './api';

interface Props {
  card: Card;
  waiting: boolean;
  onDecide: (decision: 'confirm' | 'cancel') => void;
}

/** A change that has not been made yet. The backend wrote these words from the change itself (K10). */
export function ChangeCard({ card, waiting, onDecide }: Props) {
  return (
    <section aria-label="Change to confirm" className="rounded-card bg-page p-4">
      <h3 className="font-bold break-words">{card.title}</h3>
      <dl className="mt-2 flex flex-col gap-1">
        {card.rows.map(({ label, value }) => (
          <div key={label} className="flex gap-2">
            <dt className="shrink-0 text-ink-2">{label}</dt>
            <dd className="min-w-0 font-medium break-words whitespace-pre-wrap">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          disabled={waiting}
          onClick={() => onDecide('cancel')}
          className={buttonClass('secondary')}
        >
          Cancel
        </button>
        <button type="button" disabled={waiting} onClick={() => onDecide('confirm')} className={buttonClass('primary')}>
          Confirm
        </button>
      </div>
    </section>
  );
}
