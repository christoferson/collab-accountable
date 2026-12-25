import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Breadcrumbs, type Crumb } from './Breadcrumbs';

export function Panel({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`min-w-0 rounded-panel bg-panel p-6 shadow-panel ${className}`}>{children}</section>;
}

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  /** Steps back to the list, on a detail page. */
  crumbs?: Crumb[];
  /** A colored badge before the title: an icon (lists) or an avatar (detail pages). */
  badge?: ReactNode;
}

export function PageHeader({ title, subtitle, action, crumbs, badge }: PageHeaderProps) {
  return (
    <div className="mb-6">
      {crumbs && <Breadcrumbs crumbs={crumbs} />}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          {badge}
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            {subtitle && <p className="mt-1 text-ink-2">{subtitle}</p>}
          </div>
        </div>
        {action}
      </div>
    </div>
  );
}

/** The colored square with the section's icon, as in the sidebar and the Dashboard tiles. */
export function SectionBadge({ icon: Icon, tone }: { icon: LucideIcon; tone: string }) {
  return (
    <span className={`grid size-12 shrink-0 place-items-center rounded-2xl ${tone}`}>
      <Icon className="size-6" aria-hidden />
    </span>
  );
}
