import { screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../test/mockApi';
import {
  contactDetail,
  contactRow,
  dealDetail,
  dealRow,
  openApp,
  organizationDetail,
  organizationRow,
} from '../test/recordFixtures';
import { user } from '../test/user';

afterEach(() => vi.unstubAllGlobals());

const noImpact = { contacts: 0, deals: 0, activities: 0, deals_cleared: 0 };

const pages = [
  { kind: 'organization', api: '/organizations/1', list: '/organizations', record: organizationDetail(), name: 'Acme' },
  { kind: 'contact', api: '/contacts/5', list: '/contacts', record: contactDetail(), name: 'Ada' },
  { kind: 'deal', api: '/deals/9', list: '/deals', record: dealDetail(), name: 'Big deal' },
];

describe.each(pages)('$kind page', ({ kind, api, list, record, name }) => {
  it('goes back to the list from a record that does not exist', async () => {
    mockApi({ [`GET ${api}`]: { status: 404, body: { message: 'Gone.' } }, [`GET ${list}`]: [] });
    const router = openApp(api);
    await screen.findByText(`That ${kind} does not exist. It may have been deleted.`);

    expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
    await user().click(screen.getByRole('button', { name: `Back to ${kind}s` }));

    await waitFor(() => expect(router.state.location.pathname).toBe(list));
  });

  it('shows the record after trying again when the first load failed', async () => {
    let attempts = 0;
    mockApi({
      [`GET ${api}`]: () => (++attempts === 1 ? { status: 500, body: {} } : record),
      'GET /activities?contact_id=5': [],
      'GET /activities?deal_id=9': [],
    });
    openApp(api);
    await screen.findByText(`Could not load the ${kind}.`);

    await user().click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('heading', { level: 1, name })).toBeInTheDocument();
  });

  it('deletes the record once confirmed and returns to the list without asking for it again', async () => {
    const calls = mockApi({
      [`GET ${api}`]: record,
      [`GET ${list}`]: [],
      [`GET ${api}/delete-impact`]: noImpact,
      [`DELETE ${api}`]: { status: 204 },
      'GET /activities?contact_id=5': [],
      'GET /activities?deal_id=9': [],
    });
    const router = openApp(api);
    await user().click(await screen.findByRole('button', { name: 'Delete' }));
    const confirm = screen.getByRole('button', { name: `Delete ${kind}` });
    await waitFor(() => expect(confirm).toBeEnabled());

    await user().click(confirm);

    await waitFor(() => expect(router.state.location.pathname).toBe(list));
    const deletedAt = calls.findIndex((call) => call.method === 'DELETE');
    expect(calls.slice(deletedAt + 1).some((call) => call.path === api)).toBe(false);
  });

  it('keeps the record when the delete is cancelled', async () => {
    const calls = mockApi({
      [`GET ${api}`]: record,
      [`GET ${api}/delete-impact`]: noImpact,
      'GET /activities?contact_id=5': [],
      'GET /activities?deal_id=9': [],
    });
    openApp(api);
    await user().click(await screen.findByRole('button', { name: 'Delete' }));

    await user().click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('heading', { level: 1, name })).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'DELETE')).toBe(false);
  });
});

describe('editing from a detail page', () => {
  it('saves the changed organization and closes the dialog', async () => {
    const calls = mockApi({
      'GET /organizations/1': organizationDetail({ industry: 'Software', notes: 'Key account' }),
      'PATCH /organizations/1': organizationRow(1, 'Acme Ltd'),
    });
    openApp('/organizations/1');
    await user().click(await screen.findByRole('button', { name: 'Edit' }));
    await user().type(screen.getByLabelText('Name'), ' Ltd');

    await user().click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({
      name: 'Acme Ltd',
      notes: 'Key account',
    });
  });

  it('saves the changed contact and closes the dialog', async () => {
    const calls = mockApi({
      'GET /contacts/5': contactDetail({ phone: '555 0100', email: 'ada@example.com', job_title: 'CTO' }),
      'GET /organizations': [organizationRow(1, 'Acme')],
      'GET /activities?contact_id=5': [],
      'PATCH /contacts/5': contactRow(5, 'Ada'),
    });
    openApp('/contacts/5');
    await screen.findByText('555 0100');
    await user().click(screen.getByRole('button', { name: 'Edit' }));
    await screen.findByRole('option', { name: 'Acme' });
    await user().selectOptions(screen.getByLabelText('Status'), 'customer');

    await user().click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({
      status: 'customer',
      organization_id: 1,
      phone: '555 0100',
    });
  });

  it('saves the changed deal and closes the dialog', async () => {
    const calls = mockApi({
      'GET /deals/9': dealDetail(),
      'GET /organizations': [organizationRow(1, 'Acme')],
      'GET /contacts': [],
      'GET /activities?deal_id=9': [],
      'PATCH /deals/9': dealRow(9, 'Bigger deal'),
    });
    openApp('/deals/9');
    await user().click(await screen.findByRole('button', { name: 'Edit' }));
    await screen.findByRole('option', { name: 'Acme' });
    await user().clear(screen.getByLabelText('Name'));
    await user().type(screen.getByLabelText('Name'), 'Bigger deal');

    await user().click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({ name: 'Bigger deal' });
  });
});

describe('related records on a detail page', () => {
  const lateDeal = { id: 9, name: 'Big deal', stage: 'new', value: 100, probability: 5, close_date: '2000-01-01' };

  it('says when an organization has no contacts or deals', async () => {
    mockApi({ 'GET /organizations/1': organizationDetail() });
    openApp('/organizations/1');

    expect(await screen.findByText('No contacts yet. Add one from the Contacts page.')).toBeInTheDocument();
    expect(screen.getByText('No deals yet. Add one from the Deals page.')).toBeInTheDocument();
  });

  it("marks an organization's overdue deal as late and shows a contact's job title", async () => {
    const contact = { id: 5, name: 'Ada', job_title: 'CEO', email: null, status: 'lead' };
    mockApi({ 'GET /organizations/1': organizationDetail({ contacts: [contact], deals: [lateDeal] }) });
    openApp('/organizations/1');

    const dealItem = (await screen.findByRole('link', { name: 'Big deal' })).closest('li') as HTMLElement;

    expect(within(dealItem).getByText('Late')).toBeInTheDocument();
    expect(screen.getByText('CEO')).toBeInTheDocument();
  });

  it("marks a contact's overdue deal as late", async () => {
    mockApi({ 'GET /contacts/5': contactDetail({ deals: [lateDeal] }), 'GET /activities?contact_id=5': [] });
    openApp('/contacts/5');

    const dealItem = (await screen.findByRole('link', { name: 'Big deal' })).closest('li') as HTMLElement;

    expect(within(dealItem).getByText('Late')).toBeInTheDocument();
  });

  it('says when a contact is not the main contact on any deal', async () => {
    mockApi({ 'GET /contacts/5': contactDetail(), 'GET /activities?contact_id=5': [] });
    openApp('/contacts/5');

    expect(await screen.findByText('Not the main contact on any deal yet.')).toBeInTheDocument();
  });
});

describe.each([
  { kind: 'organization', path: '/organizations/1', record: organizationDetail() },
  { kind: 'contact', path: '/contacts/5', record: contactDetail() },
  { kind: 'deal', path: '/deals/9', record: dealDetail() },
])('the $kind page', ({ path, record }) => {
  it('ends its details with who added it and who last changed it', async () => {
    mockApi({ [`GET ${path}`]: record });
    openApp(path);

    const addedBy = await screen.findByText('Added by');

    expect(addedBy.nextElementSibling).toHaveTextContent('Dana Lee');
    expect(screen.getByText('Last changed by').nextElementSibling).toHaveTextContent('sam@example.com');
  });
});
