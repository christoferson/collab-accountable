import { createBrowserRouter } from 'react-router-dom';
import { ComingSoon } from './components/ComingSoon';
import { Shell } from './components/Shell';
import { AuthGate } from './features/auth/AuthGate';
import { ContactDetailPage } from './features/contacts/ContactDetailPage';
import { ContactsPage } from './features/contacts/ContactsPage';
import { DashboardPage } from './features/dashboard/DashboardPage';
import { DealDetailPage } from './features/deals/DealDetailPage';
import { DealsPage } from './features/deals/DealsPage';
import { ImportPage } from './features/import/ImportPage';
import { InsightsPage } from './features/insights/InsightsPage';
import { OrganizationDetailPage } from './features/organizations/OrganizationDetailPage';
import { OrganizationsPage } from './features/organizations/OrganizationsPage';
import { PipelinePage } from './features/pipeline/PipelinePage';
import { SettingsPage } from './features/settings/SettingsPage';

/** The screens from the spec. */
export const routes = [
  {
    // Signed out, every address shows the sign-in screen, and signing in leaves the address as it was.
    element: (
      <AuthGate>
        <Shell />
      </AuthGate>
    ),
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/organizations', element: <OrganizationsPage /> },
      { path: '/organizations/:id', element: <OrganizationDetailPage /> },
      { path: '/contacts', element: <ContactsPage /> },
      { path: '/contacts/:id', element: <ContactDetailPage /> },
      { path: '/deals', element: <DealsPage /> },
      { path: '/deals/:id', element: <DealDetailPage /> },
      { path: '/pipeline', element: <PipelinePage /> },
      { path: '/insights', element: <InsightsPage /> },
      { path: '/import', element: <ImportPage /> },
      { path: '/settings', element: <SettingsPage /> },
      {
        path: '*',
        element: <ComingSoon title="Page not found" detail="That address doesn't exist. Use the sidebar to go back." />,
      },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
