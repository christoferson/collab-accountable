import { QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { createQueryClient } from '../api/queryClient';
import { routes } from '../routes';

/** Renders the whole app at an address, with a fresh cache. */
export function openApp(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

const createdAt = '2026-01-01T00:00:00Z';

export const organizationRow = (id: number, name: string, extra = {}) => ({
  id,
  name,
  website: null,
  industry: null,
  notes: null,
  created_at: createdAt,
  contact_count: 0,
  deal_count: 0,
  ...extra,
});

export const contactRow = (id: number, name: string, extra = {}) => ({
  id,
  name,
  email: null,
  phone: null,
  job_title: null,
  status: 'lead',
  organization_id: 1,
  organization_name: 'Acme',
  created_at: createdAt,
  ...extra,
});

export const dealRow = (id: number, name: string, extra = {}) => ({
  id,
  name,
  organization_id: 1,
  contact_id: null,
  stage: 'proposal',
  value: 5000,
  probability: 45,
  close_date: '2099-01-01',
  position: 0,
  created_at: createdAt,
  organization_name: 'Acme',
  contact_name: null,
  ...extra,
});

const authors = { added_by: 'Dana Lee', changed_by: 'sam@example.com' };

export const organizationDetail = (extra = {}) => ({
  ...authors,
  ...organizationRow(1, 'Acme'),
  contacts: [],
  deals: [],
  ...extra,
});

export const contactDetail = (extra = {}) => ({
  ...authors,
  ...contactRow(5, 'Ada'),
  organization: { id: 1, name: 'Acme' },
  deals: [],
  ...extra,
});

export const dealDetail = (extra = {}) => ({
  ...authors,
  ...dealRow(9, 'Big deal'),
  organization: { id: 1, name: 'Acme' },
  contact: null,
  ...extra,
});
