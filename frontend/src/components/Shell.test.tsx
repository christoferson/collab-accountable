import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../test/mockApi';
import { createQueryClient } from '../api/queryClient';
import { routes } from '../routes';

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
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
  it.each(screens)('opens %s inside the shell', (path, heading) => {
    open(path);

    expect(screen.getByRole('heading', { level: 1, name: heading })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByText('Your sales at a glance.')).toBeInTheDocument();
  });

  it('has the five sections in the sidebar, in order', () => {
    open('/');

    const links = within(screen.getByRole('navigation', { name: 'Main' })).getAllByRole('link');

    expect(links.map((link) => link.textContent)).toEqual([
      'Dashboard',
      'Organizations',
      'Contacts',
      'Deals',
      'Pipeline',
    ]);
  });

  it.each(['/organizations/3', '/contacts/4', '/deals/5'])('opens the detail page %s inside the shell', (path) => {
    open(path);

    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('marks the current section and leaves the others plain', () => {
    open('/organizations/3');

    const nav = within(screen.getByRole('navigation', { name: 'Main' }));
    expect(nav.getByRole('link', { name: 'Organizations' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
  });

  it.each(screens)('has the dark mode switch below the sections on %s', (path) => {
    open(path);

    const nav = screen.getByRole('navigation', { name: 'Main' });
    const darkSwitch = screen.getByRole('switch', { name: 'Dark mode' });

    expect(nav.compareDocumentPosition(darkSwitch)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('changes screen when a sidebar item is clicked, keeping the shell', async () => {
    open('/');

    await userEvent.click(screen.getByRole('link', { name: 'Pipeline' }));

    expect(screen.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });

  it('says so for an address that does not exist', () => {
    open('/nowhere');

    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
  });
});
