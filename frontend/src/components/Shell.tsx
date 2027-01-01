import { Building2, ChartColumn, Columns3, Handshake, LayoutDashboard, Users } from 'lucide-react';
import { useCallback, useRef, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { CopilotPanel } from '../features/copilot/CopilotPanel';
import { useSettings } from '../features/settings/api';
import { TopBar } from './TopBar';

const NAV = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/organizations', label: 'Organizations', icon: Building2, end: false },
  { to: '/contacts', label: 'Contacts', icon: Users, end: false },
  { to: '/deals', label: 'Deals', icon: Handshake, end: false },
  { to: '/pipeline', label: 'Pipeline', icon: Columns3, end: false },
  { to: '/insights', label: 'Insights', icon: ChartColumn, end: false },
];

/** The sidebar and the content area every screen sits in. The sidebar is 240 px wide. */
export function Shell() {
  const [copilot, setCopilot] = useState(false);
  const companyName = useSettings().data?.company_name;
  const copilotButton = useRef<HTMLButtonElement>(null);
  const closeCopilot = useCallback(() => {
    setCopilot(false);
    copilotButton.current?.focus();
  }, []);
  return (
    <div className="grid min-h-screen grid-cols-[256px_1fr]">
      <aside className="sticky top-4 m-4 mr-0 flex h-[calc(100vh-2rem)] flex-col gap-7 rounded-panel bg-panel px-4 py-6 shadow-panel">
        <div className="flex items-center gap-3 px-2">
          <div
            className="grid size-10 place-items-center rounded-xl bg-sea-green text-xl font-bold text-midnight"
            aria-hidden
          >
            A
          </div>
          <span className="text-[21px] font-bold tracking-tight">Accountable</span>
        </div>
        <p className="-mt-4 px-2 font-serif text-base italic text-ink-2">Your sales at a glance.</p>
        {companyName && <p className="-mt-4 px-2 font-semibold wrap-anywhere">{companyName}</p>}
        <nav aria-label="Main" className="flex flex-col gap-1">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex h-11 items-center gap-3 rounded-[10px] px-3 font-medium ${
                  isActive ? 'bg-sea-green font-semibold text-midnight' : 'text-ink-2 hover:bg-page'
                }`
              }
            >
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 py-4 pr-8 pl-6">
        <TopBar copilotOpen={copilot} copilotButton={copilotButton} onCopilot={() => setCopilot(!copilot)} />
        <Outlet />
      </main>
      <CopilotPanel open={copilot} onClose={closeCopilot} />
    </div>
  );
}
