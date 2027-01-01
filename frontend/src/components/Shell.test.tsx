import { render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../test/mockApi';
import { createQueryClient } from '../api/queryClient';
import { routes } from '../routes';
import { user } from '../test/user';

/** Opens an address and waits for the sign-in gate to show the app. */
async function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  await screen.findByRole('navigation', { name: 'Main' });
}

const screens: [string, string][] = [
  ['/', 'Dashboard'],
  ['/organizations', 'Organizations'],
  ['/contacts', 'Contacts'],
  ['/deals', 'Deals'],
  ['/pipeline', 'Pipeline'],
];

beforeEach(() => {
  mockApi({ 'GET /organizations': [], 'GET /contacts': [], 'GET /deals': [] });
});
afterEach(() => vi.unstubAllGlobals());

describe('the app shell', () => {
  it.each(screens)('opens %s inside the shell', async (path, heading) => {
    await open(path);

    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByText('Your sales at a glance.')).toBeInTheDocument();
  });

  it('has the six sections in the sidebar, in order', async () => {
    await open('/');

    const links = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link');

    expect(links.map((link) => link.textContent)).toEqual([
      'Dashboard',
      'Organizations',
      'Contacts',
      'Deals',
      'Pipeline',
      'Insights',
    ]);
  });

  it('shows the company name under the tagline once one is set', async () => {
    mockApi({
      'GET /organizations': [],
      'GET /settings': { company_name: 'Kite Works', cold_after_days: 21, changed_by: 'Sam', changed_at: null },
    });

    await open('/organizations');

    const name = await screen.findByText('Kite Works');
    expect(screen.getByText('Your sales at a glance.').nextElementSibling).toBe(name);
  });

  it('adds nothing to the sidebar without a company name', async () => {
    await open('/');

    expect(screen.getByText('Your sales at a glance.').nextElementSibling).toBe(
      screen.getByRole('navigation', { name: 'Main' }),
    );
  });

  it.each(['/organizations/3', '/contacts/4', '/deals/5'])(
    'opens the detail page %s inside the shell',
    async (path) => {
      await open(path);

      expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toBeInTheDocument();
    },
  );

  it('marks the current section and leaves the others plain', async () => {
    await open('/organizations/3');

    const nav = within(screen.getByRole('navigation', { name: 'Main' }));
    expect(nav.getByRole('link', { name: 'Organizations' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it('changes screen when a sidebar item is clicked, keeping the shell', async () => {
    await open('/');

    await user().click(screen.getByRole('link', { name: 'Pipeline' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('says so for an address that does not exist', async () => {
    await open('/nowhere');

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });
});
