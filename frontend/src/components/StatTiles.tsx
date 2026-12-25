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

export function StatRow({ children }: { children: ReactNode }) {
  return <div className="mb-5 grid grid-cols-[repeat(auto-fit,minmax(210px,1fr))] gap-5">{children}</div>;
}
