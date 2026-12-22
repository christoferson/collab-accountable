import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it } from 'vitest';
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
  ['/organizations/3', 'Organization 3'],
  ['/contacts', 'Contacts'],
  ['/contacts/4', 'Contact 4'],
  ['/deals', 'Deals'],
  ['/deals/5', 'Deal 5'],
  ['/pipeline', 'Pipeline'],
];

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

    expect(links.map((link) => link.textContent)).toEqual(['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline']);
  });

  it('marks the current section and leaves the others plain', () => {
    open('/organizations/3');

    const nav = within(screen.getByRole('navigation', { name: 'Main' }));
    expect(nav.getByRole('link', { name: 'Organizations' })).toHaveAttribute('aria-current', 'page');
    expect(nav.getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute('aria-current');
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
