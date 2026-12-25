import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../test/mockApi';
import { contactRow, dealRow, openApp, organizationRow } from '../test/recordFixtures';

afterEach(() => vi.unstubAllGlobals());

const linkNames = (pattern: RegExp) => screen.getAllByRole('link', { name: pattern }).map((link) => link.textContent);

describe.each([
  { plural: 'contacts', path: '/contacts', record: contactRow(1, 'Ada'), name: 'Ada' },
  { plural: 'deals', path: '/deals', record: dealRow(1, 'Big deal'), name: 'Big deal' },
  { plural: 'organizations', path: '/organizations', record: organizationRow(1, 'Acme'), name: 'Acme' },
])('$plural list', ({ path, record, name }) => {
  it('loads after trying again when the server first failed', async () => {
    let attempts = 0;
    mockApi({
      [`GET ${path}`]: () => (++attempts === 1 ? { status: 500, body: { message: 'Server broke.' } } : [record]),
    });
    openApp(path);
    await screen.findByText('Server broke.');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByRole('link', { name })).toBeInTheDocument();
  });

  it('closes the edit dialog on cancel without saving', async () => {
    const calls = mockApi({ [`GET ${path}`]: [record] });
    openApp(path);
    await userEvent.click(await screen.findByRole('button', { name: `Edit ${name}` }));

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(calls.every((call) => call.method === 'GET')).toBe(true);
  });

  it('closes the delete dialog on cancel', async () => {
    mockApi({ [`GET ${path}`]: [record] });
    openApp(path);
    await userEvent.click(await screen.findByRole('button', { name: `Delete ${name}` }));

    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('contact list', () => {
  const lists = { 'GET /organizations': [organizationRow(1, 'Acme')] };

  it('adds a contact and sends the chosen organization', async () => {
    const calls = mockApi({ ...lists, 'GET /contacts': [], 'POST /contacts': contactRow(2, 'Eve') });
    openApp('/contacts');
    await screen.findByText('No contacts yet. Add the first one.');
    await userEvent.click(screen.getAllByRole('button', { name: 'New contact' })[0]);
    await userEvent.type(screen.getByLabelText('Name'), 'Eve');
    await userEvent.selectOptions(
      screen.getByLabelText('Organization'),
      await screen.findByRole('option', { name: 'Acme' }),
    );

    await userEvent.click(screen.getByRole('button', { name: 'Add contact' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({ name: 'Eve', organization_id: 1 });
  });

  it("shows the server's message about the whole form and keeps the dialog open", async () => {
    mockApi({
      ...lists,
      'GET /contacts': [contactRow(1, 'Ada')],
      'PATCH /contacts/1': { status: 409, body: { message: 'Someone else changed this.' } },
    });
    openApp('/contacts');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Ada' }));
    await screen.findByRole('option', { name: 'Acme' });

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Someone else changed this.');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('finds a contact by their status', async () => {
    mockApi({ 'GET /contacts': [contactRow(1, 'Ada'), contactRow(2, 'Grace', { status: 'customer' })] });
    openApp('/contacts');
    await screen.findByRole('link', { name: 'Ada' });

    await userEvent.type(screen.getByRole('searchbox'), 'customer');

    expect(linkNames(/Ada|Grace/)).toEqual(['Grace']);
  });

  it('sorts by job title with blank titles last and ignoring case', async () => {
    mockApi({
      'GET /contacts': [
        contactRow(1, 'Nobody'),
        contactRow(2, 'Zed', { job_title: 'writer' }),
        contactRow(3, 'Ann', { job_title: 'Analyst' }),
        contactRow(4, 'Blank', { job_title: '' }),
      ],
    });
    openApp('/contacts');
    await screen.findByRole('link', { name: 'Zed' });

    await userEvent.click(screen.getByRole('button', { name: 'Job title' }));

    expect(linkNames(/Nobody|Zed|Ann|Blank/)).toEqual(['Ann', 'Zed', 'Nobody', 'Blank']);
  });
});

describe('deal list', () => {
  const deals = [
    dealRow(1, 'Alpha', { stage: 'won', value: 700, probability: 100, contact_id: 4, contact_name: 'Ada' }),
    dealRow(2, 'Beta', { stage: 'new', value: 300, probability: 5, close_date: '2000-01-01' }),
    dealRow(3, 'Gamma', { stage: 'negotiation', value: 1000, probability: 70 }),
  ];
  const lists = { 'GET /deals': deals, 'GET /organizations': [organizationRow(1, 'Acme')], 'GET /contacts': [] };
  const names = /Alpha|Beta|Gamma/;

  it('totals the open and won values', async () => {
    mockApi(lists);
    openApp('/deals');
    await screen.findByRole('link', { name: 'Alpha' });

    expect(screen.getByText('$1,300 USD')).toBeInTheDocument();
    expect(screen.getAllByText('$700 USD')).toHaveLength(2);
    expect(screen.getByRole('link', { name: 'Ada' })).toHaveAttribute('href', '/contacts/4');
  });

  it('sorts stages in pipeline order and values by size', async () => {
    mockApi(lists);
    openApp('/deals');
    await screen.findByRole('link', { name: 'Alpha' });

    await userEvent.click(screen.getByRole('button', { name: 'Stage' }));
    expect(linkNames(names)).toEqual(['Beta', 'Gamma', 'Alpha']);

    await userEvent.click(screen.getByRole('button', { name: 'Value' }));
    expect(linkNames(names)).toEqual(['Beta', 'Alpha', 'Gamma']);
    await userEvent.click(screen.getByRole('button', { name: 'Value' }));
    expect(linkNames(names)).toEqual(['Gamma', 'Alpha', 'Beta']);
  });

  it.each([
    ['negotiation', 'Gamma'],
    ['300', 'Beta'],
    ['100%', 'Alpha'],
    ['Jan 2000', 'Beta'],
  ])('finds a deal by "%s" as shown in the table', async (query, expected) => {
    mockApi(lists);
    openApp('/deals');
    await screen.findByRole('link', { name: 'Alpha' });

    await userEvent.type(screen.getByRole('searchbox'), query);

    expect(linkNames(names)).toEqual([expected]);
  });

  it('adds a deal and sends it to the server', async () => {
    const calls = mockApi({ ...lists, 'POST /deals': dealRow(4, 'Delta') });
    openApp('/deals');
    await userEvent.click(await screen.findByRole('button', { name: 'New deal' }));
    await userEvent.type(screen.getByLabelText('Name'), 'Delta');
    await userEvent.selectOptions(
      screen.getByLabelText('Organization'),
      await screen.findByRole('option', { name: 'Acme' }),
    );
    await userEvent.type(screen.getByLabelText('Value (US dollars)'), '900');
    fireEvent.change(screen.getByLabelText('Close date'), { target: { value: '2099-03-04' } });

    await userEvent.click(screen.getByRole('button', { name: 'Add deal' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
      name: 'Delta',
      organization_id: 1,
      value: 900,
      close_date: '2099-03-04',
    });
  });

  it("shows the server's message beside the deal field it refuses", async () => {
    mockApi({ ...lists, 'PATCH /deals/3': { status: 422, body: { errors: { name: 'Name is taken.' } } } });
    openApp('/deals');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit Gamma' }));
    await screen.findByRole('option', { name: 'Acme' });

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByText('Name is taken.')).toBeInTheDocument();
  });
});

describe('organization list', () => {
  it('reloads the list after an organization is deleted', async () => {
    let deleted = false;
    mockApi({
      'GET /organizations': () => (deleted ? [] : [organizationRow(1, 'Acme')]),
      'GET /organizations/1/delete-impact': { contacts: 0, deals: 0, activities: 0 },
      'DELETE /organizations/1': () => {
        deleted = true;
        return { status: 204 };
      },
    });
    openApp('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Acme' }));
    await screen.findByText('Nothing else will be deleted.');

    await userEvent.click(screen.getByRole('button', { name: 'Delete organization' }));

    expect(await screen.findByText('No organizations yet. Add the first one.')).toBeInTheDocument();
  });

  it('will not delete when what else goes could not be checked', async () => {
    mockApi({ 'GET /organizations': [organizationRow(1, 'Acme')] });
    openApp('/organizations');

    await userEvent.click(await screen.findByRole('button', { name: 'Delete Acme' }));

    const dialog = screen.getByRole('dialog');
    expect(await within(dialog).findByText('Could not check what else will be deleted.')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Delete organization' })).toBeDisabled();
  });

  it('says why a delete failed and keeps the dialog open', async () => {
    mockApi({
      'GET /organizations': [organizationRow(1, 'Acme')],
      'GET /organizations/1/delete-impact': { contacts: 0, deals: 0, activities: 0 },
      'DELETE /organizations/1': { status: 409, body: { message: 'It is in use.' } },
    });
    openApp('/organizations');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete Acme' }));
    await screen.findByText('Nothing else will be deleted.');

    await userEvent.click(screen.getByRole('button', { name: 'Delete organization' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('It is in use.');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
