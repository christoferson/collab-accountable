import { Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ReactNode } from 'react';

/** Edit and delete as icon buttons with tooltips and accessible names. */
export function RowActions({ name, onEdit, onDelete }: { name: string; onEdit: () => void; onDelete: () => void }) {
  return (
    <span className="flex justify-end gap-1">
      <button
        type="button"
        aria-label={`Edit ${name}`}
        title="Edit"
        onClick={onEdit}
        className="grid size-9 place-items-center rounded-control hover:bg-white"
      >
        <Pencil className="size-4" aria-hidden />
      </button>
      <button
        type="button"
        aria-label={`Delete ${name}`}
        title="Delete"
        onClick={onDelete}
        className="grid size-9 place-items-center rounded-control text-raspberry hover:bg-white"
      >
        <Trash2 className="size-4" aria-hidden />
      </button>
    </span>
  );
}

/** A link to another record's page. */
export function RecordLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="font-medium text-cerulean hover:underline">
      {children}
    </Link>
  );
}

/** Label and value pairs for a details panel. */
export function DetailList({ items }: { items: { label: string; value: ReactNode }[] }) {
  return (
    <dl className="grid grid-cols-[140px_1fr] gap-x-4 gap-y-3">
      {items.map(({ label, value }) => (
        <div key={label} className="contents">
          <dt className="text-ink-2">{label}</dt>
          <dd className="min-w-0 break-words">{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}
