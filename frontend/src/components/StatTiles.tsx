import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** A small figure with a colored icon, shown above a list. */
export function StatTile({
  icon: Icon,
  tone,
  label,
  children,
}: {
  icon: LucideIcon;
  tone: string;
  label: string;
  children: ReactNode;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-panel bg-panel px-5 py-4 shadow-panel">
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${tone}`}>
        <Icon className="size-5" aria-hidden />
      </span>
      <div>
        <p className="text-sm font-medium text-ink-2">{label}</p>
        <p className="text-[22px] leading-tight font-semibold">{children}</p>
      </div>
    </div>
  );
}

/** `columns` replaces the usual rule for how many tiles go side by side, for a screen with wider figures. */
export function StatRow({
  children,
  columns = 'grid-cols-[repeat(auto-fit,minmax(210px,1fr))]',
}: {
  children: ReactNode;
  columns?: string;
}) {
  return <div className={`mb-5 grid gap-5 ${columns}`}>{children}</div>;
}
