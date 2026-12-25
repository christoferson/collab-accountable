import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../api/queryClient';
import { routes } from '../routes';
import { mockApi } from '../test/mockApi';

afterEach(() => vi.unstubAllGlobals());

function open(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <QueryClientProvider client={createQueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
  return router;
}

const org = (id: number, name: string, extra = {}) => ({
  id,
  name,
  website: null,
  industry: 'Software',
  notes: null,
  created_at: '2026-01-01T00:00:00Z',
  contact_count: 2,
  deal_count: 1,
  ...extra,
});
const person = (id: number, name: string, status: string, organization_id = 1) => ({
  id,
  name,
  email: null,
  phone: null,
  job_title: 'Manager',
  status,
  organization_id,
  organization_name: 'Acme',
  created_at: '2026-01-01T00:00:00Z',
});
const deal = (id: number, name: string, extra = {}) => ({
  id,
  name,
  organization_id: 1,
  contact_id: null,
  stage: 'proposal',
  value: 5000,
  probability: 45,
  close_date: '2099-01-01',
  position: 0,
  created_at: '2026-01-01T00:00:00Z',
  organization_name: 'Acme',
  contact_name: null,
  ...extra,
});

describe('organizations screen', () => {
  const lists = { 'GET /organizations': [org(1, 'Acme'), org(2, 'Zeta')] };

  it('lists organizations with their counts', async () => {
    mockApi(lists);
    open('/organizations');

    // The first test in the file also pays for the first render, which on a busy machine passes the 1 s default.
    const acme = await screen.findByRole('link', { name: 'Acme' }, { timeout: 4000 });
    expect(acme).toHaveAttribute('href', '/organizations/1');
    expect(screen.getByRole('link', { name: 'Zeta' })).toBeInTheDocument();
  });

  it('shows an empty state with a way to add the first one', async () => {
    mockApi({ 'GET /organizations': [] });
    open('/organizations');

    expect(await screen.findByText('No organizations yet. Add the first one.')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /New organization/ }).length).toBeGreaterThan(0);
  });

  it('shows an error with a retry when the list cannot load', async () => {
    mockApi({});
    open('/organizations');

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('will not save a new organization without a name, and says why next to the field', async () => {
    const calls = mockApi(lists);
    open('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: 'New organization' }));

    await userEvent.click(screen.getByRole('button', { name: 'Add organization' }));

    expect(await screen.findByText('Enter a name.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
  });

  it('adds an organization, closes the dialog and reloads the list', async () => {
    let created = false;
    const calls = mockApi({
      'GET /organizations': () => (created ? [org(1, 'Acme'), org(3, 'Newco')] : [org(1, 'Acme')]),
      'POST /organizations': () => {
        created = true;
        return { status: 201, body: org(3, 'Newco') };
      },
    });
    open('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: 'New organization' }));

    await userEvent.type(screen.getByLabelText('Name'), ' Newco ');
    await userEvent.click(screen.getByRole('button', { name: 'Add organization' }));

    expect(await screen.findByRole('link', { name: 'Newco' })).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(calls.find((call) => call.method === 'POST')?.body).toEqual({
      name: 'Newco',
      website: null,
      industry: null,
      notes: null,
    });
  });

  it("shows the server's message beside the field when it refuses", async () => {
    mockApi({
      ...lists,
      'POST /organizations': { status: 422, body: { errors: { name: 'That name is taken.' } } },
    });
    open('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: 'New organization' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Acme');

    await userEvent.click(screen.getByRole('button', { name: 'Add organization' }));

    expect(await screen.findByText('That name is taken.')).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('fills the edit form with the record and saves only on submit', async () => {
    const calls = mockApi({ ...lists, 'PATCH /organizations/1': { body: org(1, 'Acme 2') } });
    open('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Acme' }));

    const name = screen.getByLabelText('Name');
    expect(name).toHaveValue('Acme');
    expect(screen.getByRole('dialog', { name: 'Edit organization' })).toBeInTheDocument();
    await userEvent.clear(name);
    await userEvent.type(name, 'Acme 2');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({ name: 'Acme 2' }));
  });

  it('asks before deleting, says what else goes, and deletes only when confirmed', async () => {
    const calls = mockApi({
      ...lists,
      'GET /organizations/1/delete-impact': { contacts: 3, deals: 4, activities: 12 },
      'DELETE /organizations/1': { status: 204 },
    });
    open('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Acme' }));

    expect(await screen.findByText('This also deletes 3 contacts, 4 deals and 12 activities.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'DELETE')).toBe(false);

    await userEvent.click(screen.getByRole('button', { name: 'Delete organization' }));

    await waitFor(() =>
      expect(calls.some((call) => call.method === 'DELETE' && call.path === '/organizations/1')).toBe(true),
    );
  });

  it('cancelling the delete deletes nothing', async () => {
    const calls = mockApi({ ...lists, 'GET /organizations/1/delete-impact': { contacts: 0, deals: 0, activities: 0 } });
    open('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Acme' }));
    await screen.findByText('Nothing else will be deleted.');

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(calls.some((call) => call.method === 'DELETE')).toBe(false);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('contacts screen', () => {
  const lists = {
    'GET /contacts': [
      person(1, 'Ada Lovelace', 'lead'),
      person(2, 'Grace Hopper', 'customer'),
      person(3, 'Alan Turing', 'customer'),
    ],
    'GET /organizations': [org(1, 'Acme')],
  };

  it('filters by status, and the filter works together with search', async () => {
    mockApi(lists);
    open('/contacts');
    await screen.findByRole('link', { name: 'Ada Lovelace' });
    const group = screen.getByRole('group', { name: 'Filter by status' });

    await userEvent.click(within(group).getByRole('button', { name: 'Customer' }));
    expect(screen.queryByRole('link', { name: 'Ada Lovelace' })).toBeNull();
    expect(screen.getAllByRole('link', { name: /Hopper|Turing/ })).toHaveLength(2);

    await userEvent.type(screen.getByRole('searchbox'), 'grace');
    expect(screen.getAllByRole('link', { name: /Hopper|Turing/ })).toHaveLength(1);

    await userEvent.click(within(group).getByRole('button', { name: 'All' }));
    expect(screen.getByRole('link', { name: 'Grace Hopper' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Ada Lovelace' })).toBeNull();
  });

  it('keeps the filter buttons when a status has nobody, so it can be changed back', async () => {
    mockApi(lists);
    open('/contacts');
    await screen.findByRole('link', { name: 'Ada Lovelace' });

    await userEvent.click(screen.getByRole('button', { name: 'Qualified' }));

    expect(screen.getByText('No contacts with that status.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'All' })).toBeInTheDocument();
  });

  it('says what a contact delete does to their deals', async () => {
    mockApi({ ...lists, 'GET /contacts/1/delete-impact': { activities: 2, deals_cleared: 1 } });
    open('/contacts');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Ada Lovelace' }));

    expect(
      await screen.findByText('This also deletes 2 activities. 1 deal will stay, with no main contact.'),
    ).toBeInTheDocument();
  });

  it('needs an organization for a new contact', async () => {
    mockApi(lists);
    open('/contacts');
    await userEvent.click(await screen.findByRole('button', { name: 'New contact' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Eve');

    await userEvent.click(screen.getByRole('button', { name: 'Add contact' }));

    expect(await screen.findByText('Choose an organization.')).toBeInTheDocument();
  });
});

describe('deals screen', () => {
  const lists = {
    'GET /deals': [
      deal(1, 'Late deal', { close_date: '2000-01-01' }),
      deal(2, 'Future deal'),
      deal(3, 'Old won deal', { stage: 'won', close_date: '2000-01-01', probability: 100 }),
    ],
    'GET /organizations': [org(1, 'Acme'), org(2, 'Zeta')],
    'GET /contacts': [person(1, 'Ada', 'lead', 1), person(2, 'Zed', 'lead', 2)],
  };

  it('shows stage, probability and value, and "Late" only on open deals past their close date', async () => {
    mockApi(lists);
    open('/deals');
    await screen.findByRole('link', { name: 'Late deal' });

    const rowOf = (name: string) => screen.getByRole('link', { name }).closest('tr') as HTMLElement;
    expect(within(rowOf('Late deal')).getByText('Late')).toBeInTheDocument();
    expect(within(rowOf('Future deal')).queryByText('Late')).toBeNull();
    expect(within(rowOf('Old won deal')).queryByText('Late')).toBeNull();
    expect(within(rowOf('Future deal')).getByText('Proposal')).toBeInTheDocument();
    expect(within(rowOf('Future deal')).getByText('45%')).toBeInTheDocument();
    expect(within(rowOf('Future deal')).getByText('$5,000 USD')).toBeInTheDocument();
  });

  it('starts a new deal at the usual probability, and the probability follows the stage', async () => {
    mockApi(lists);
    open('/deals');
    await userEvent.click(await screen.findByRole('button', { name: 'New deal' }));

    expect(screen.getByLabelText('Probability (%)')).toHaveValue('5');
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'negotiation');
    expect(screen.getByLabelText('Probability (%)')).toHaveValue('70');

    await userEvent.clear(screen.getByLabelText('Probability (%)'));
    await userEvent.type(screen.getByLabelText('Probability (%)'), '55');
    expect(screen.getByLabelText('Probability (%)')).toHaveValue('55');
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'won');
    expect(screen.getByLabelText('Probability (%)')).toHaveValue('100');
  });

  it('only offers people from the chosen organization as the main contact', async () => {
    mockApi(lists);
    open('/deals');
    await userEvent.click(await screen.findByRole('button', { name: 'New deal' }));
    const contact = screen.getByLabelText('Main contact');
    expect(contact).toBeDisabled();

    await userEvent.selectOptions(screen.getByLabelText('Organization'), 'Acme');
    expect(
      within(contact)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['No main contact', 'Ada']);

    await userEvent.selectOptions(contact, 'Ada');
    await userEvent.selectOptions(screen.getByLabelText('Organization'), 'Zeta');
    expect(contact).toHaveValue('');
    expect(
      within(contact)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['No main contact', 'Zed']);
  });

  it('gives a message for each field and sends nothing until they are fixed', async () => {
    const calls = mockApi(lists);
    open('/deals');
    await userEvent.click(await screen.findByRole('button', { name: 'New deal' }));
    await userEvent.type(screen.getByLabelText('Value (US dollars)'), '12.5');

    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));

    expect(await screen.findByText('Enter a name.')).toBeInTheDocument();
    expect(screen.getByText('Choose an organization.')).toBeInTheDocument();
    expect(screen.getByText('Enter a whole number of US dollars, 0 or more.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'POST')).toBe(false);
  });

  it('lets the stage be changed when editing', async () => {
    const calls = mockApi({ ...lists, 'PATCH /deals/2': { body: deal(2, 'Future deal', { stage: 'negotiation' }) } });
    open('/deals');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Future deal' }));

    expect(screen.getByLabelText('Stage')).toHaveValue('proposal');
    await userEvent.selectOptions(screen.getByLabelText('Stage'), 'negotiation');
    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({
        stage: 'negotiation',
        probability: 70,
      }),
    );
  });
});

describe('detail pages', () => {
  it('shows an organization with its contacts and deals as links', async () => {
    mockApi({
      'GET /organizations/1': {
        ...org(1, 'Acme'),
        website: 'acme.example.com',
        contacts: [{ id: 5, name: 'Ada', job_title: 'CEO', email: null, status: 'lead' }],
        deals: [{ id: 9, name: 'Big deal', stage: 'new', value: 100, probability: 5, close_date: '2099-01-01' }],
      },
    });
    open('/organizations/1');

    expect(await screen.findByRole('heading', { level: 1, name: 'Acme' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ada' })).toHaveAttribute('href', '/contacts/5');
    expect(screen.getByRole('link', { name: 'Big deal' })).toHaveAttribute('href', '/deals/9');
    expect(screen.getByText('acme.example.com')).toBeInTheDocument();
  });

  it('shows a contact with a link to their organization and their deals', async () => {
    mockApi({
      'GET /contacts/5': {
        ...person(5, 'Ada', 'lead'),
        organization: { id: 1, name: 'Acme' },
        deals: [{ id: 9, name: 'Big deal', stage: 'new', value: 100, probability: 5, close_date: '2099-01-01' }],
      },
    });
    open('/contacts/5');

    expect(await screen.findByRole('heading', { level: 1, name: 'Ada' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Acme' })).toHaveAttribute('href', '/organizations/1');
    expect(screen.getByRole('link', { name: 'Big deal' })).toHaveAttribute('href', '/deals/9');
  });

  it('shows a deal with its organization and main contact, and Late when it is', async () => {
    mockApi({
      'GET /deals/9': {
        ...deal(9, 'Big deal', { close_date: '2000-01-01' }),
        organization: { id: 1, name: 'Acme' },
        contact: { id: 5, name: 'Ada' },
      },
    });
    open('/deals/9');

    expect(await screen.findByRole('heading', { level: 1, name: 'Big deal' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Acme' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ada' })).toHaveAttribute('href', '/contacts/5');
    expect(screen.getByText('Late')).toBeInTheDocument();
  });

  it('says so when the record does not exist', async () => {
    mockApi({ 'GET /deals/404': { status: 404, body: { message: 'That deal does not exist.' } } });
    open('/deals/404');

    expect(await screen.findByText(/does not exist/)).toBeInTheDocument();
    expect(screen.getByRole('navigation', { name: 'Main' })).toBeInTheDocument();
  });
});
