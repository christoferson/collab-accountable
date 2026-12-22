import { createBrowserRouter, useParams } from 'react-router-dom';
import { ComingSoon } from './components/ComingSoon';
import { Shell } from './components/Shell';
import { DemoPage } from './features/demo/DemoPage';

function Detail({ title, phase }: { title: string; phase: string }) {
  const { id } = useParams();
  return <ComingSoon title={`${title} ${id}`} detail={`This page is built in ${phase}.`} />;
}

/** The eight screens from the spec, plus a temporary page for the shared pieces (removed in Phase 8). */
export const routes = [
  {
    element: <Shell />,
    children: [
      { path: '/', element: <ComingSoon title="Dashboard" detail="This screen is built in Phase 7." /> },
      { path: '/organizations', element: <ComingSoon title="Organizations" detail="This screen is built in Phase 4." /> },
      { path: '/organizations/:id', element: <Detail title="Organization" phase="Phase 4" /> },
      { path: '/contacts', element: <ComingSoon title="Contacts" detail="This screen is built in Phase 4." /> },
      { path: '/contacts/:id', element: <Detail title="Contact" phase="Phase 4" /> },
      { path: '/deals', element: <ComingSoon title="Deals" detail="This screen is built in Phase 4." /> },
      { path: '/deals/:id', element: <Detail title="Deal" phase="Phase 4" /> },
      { path: '/pipeline', element: <ComingSoon title="Pipeline" detail="This screen is built in Phase 6." /> },
      { path: '/shared-pieces', element: <DemoPage /> },
      { path: '*', element: <ComingSoon title="Page not found" detail="That address doesn't exist. Use the sidebar to go back." /> },
    ],
  },
];

export const createRouter = () => createBrowserRouter(routes);
