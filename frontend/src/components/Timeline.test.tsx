import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../api/queryClient';
import { mockApi } from '../test/mockApi';
import { Timeline } from './Timeline';
import { user } from '../test/user';

afterEach(() => vi.unstubAllGlobals());

const entry = (id: number, extra = {}) => ({
  id,
  type: 'call',
  contact_id: 1,
  deal_id: null,
  description: `Entry ${id}`,
  occurred_at: '2026-06-10T12:00:00Z',
  follow_up_date: null,
  done: false,
  contact_name: 'Ada',
  deal_name: null,
  overdue: false,
  added_by: 'Dana Lee',
  ...extra,
});

function show(owner: { contactId: number } | { dealId: number } = { contactId: 1 }) {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <Timeline owner={owner} />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('Timeline', () => {
  it('asks for the contact timeline or the deal timeline', async () => {
    const calls = mockApi({ 'GET /activities?contact_id=1': [], 'GET /activities?deal_id=7': [] });

    show({ contactId: 1 });
    await screen.findByText(/Nothing logged yet/);
    expect(calls[0].path).toBe('/activities?contact_id=1');
  });

  it('shows the entries in the order the server gives (newest first), with their type', async () => {
    mockApi({ 'GET /activities?contact_id=1': [entry(2, { type: 'email' }), entry(1, { type: 'note' })] });
    show();

    const items = await screen.findAllByRole('listitem');

    expect(items.map((item) => within(item).getByText(/Entry \d/).textContent)).toEqual(['Entry 2', 'Entry 1']);
    expect(within(items[0]).getByLabelText('Email')).toBeInTheDocument();
    expect(within(items[1]).getByLabelText('Note')).toBeInTheDocument();
  });

  it('says who added each entry', async () => {
    mockApi({
      'GET /activities?contact_id=1': [entry(2, { added_by: 'sam@example.com' }), entry(1)],
    });
    show();

    const items = await screen.findAllByRole('listitem');

    expect(items[0]).toHaveTextContent('Added by sam@example.com');
    expect(items[1]).toHaveTextContent('Added by Dana Lee');
  });

  it('says so when nothing is logged, and when it cannot load', async () => {
    mockApi({ 'GET /activities?contact_id=1': [] });
    show();
    expect(await screen.findByText('Nothing logged yet. Log the first call, email or note.')).toBeInTheDocument();
    vi.unstubAllGlobals();
  });

  it('shows an error with a retry when the timeline cannot load', async () => {
    mockApi({});
    show();

    expect(await screen.findByText('Could not load the timeline.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
  });

  it('shows follow-up status: due, overdue and done', async () => {
    mockApi({
      'GET /activities?contact_id=1': [
        entry(1, { follow_up_date: '2099-01-01' }),
        entry(2, { follow_up_date: '2000-01-01', overdue: true }),
        entry(3, { follow_up_date: '2000-01-01', done: true }),
      ],
    });
    show();

    expect(await screen.findByText('Follow up by 1 Jan 2099')).toBeInTheDocument();
    expect(screen.getByText('Overdue, was due 1 Jan 2000')).toHaveClass('text-danger-text');
    expect(screen.getByText('Done, was due 1 Jan 2000')).toBeInTheDocument();
    expect(screen.getByLabelText('Mark done: Entry 3')).toBeChecked();
    expect(screen.getByLabelText('Mark done: Entry 1')).not.toBeChecked();
  });

  it('marks a follow-up done with one click', async () => {
    const calls = mockApi({
      'GET /activities?contact_id=1': [entry(1, { follow_up_date: '2099-01-01' })],
      'PATCH /activities/1': entry(1, { done: true }),
    });
    show();

    await user().click(await screen.findByLabelText('Mark done: Entry 1'));

    await waitFor(() => expect(calls.find((call) => call.method === 'PATCH')?.body).toEqual({ done: true }));
  });

  it('names the deal an entry came from, with a link, in a contact timeline', async () => {
    mockApi({ 'GET /activities?contact_id=1': [entry(1, { contact_id: null, deal_id: 9, deal_name: 'Big deal' })] });
    show();

    expect(await screen.findByRole('link', { name: 'Big deal' })).toHaveAttribute('href', '/deals/9');
  });

  it('has no edit or delete buttons on a stage change, and nothing to mark done', async () => {
    mockApi({
      'GET /activities?deal_id=7': [
        entry(1, { type: 'stage_change', contact_id: null, deal_id: 7, description: 'Moved from New to Qualified' }),
      ],
    });
    show({ dealId: 7 });

    const item = (await screen.findByText('Moved from New to Qualified')).closest('li') as HTMLElement;

    expect(within(item).queryByRole('button')).toBeNull();
    expect(within(item).getByLabelText('Stage change')).toBeInTheDocument();
  });

  it('logs an activity on the contact, checking the form first', async () => {
    const calls = mockApi({
      'GET /activities?contact_id=1': [],
      'POST /activities': { status: 201, body: entry(5) },
    });
    show();
    await user().click(await screen.findByRole('button', { name: 'Log activity' }));

    const dialog = screen.getByRole('dialog', { name: 'Log activity' });
    await user().click(within(dialog).getByRole('button', { name: 'Log activity' }));
    expect(await screen.findByText('Enter a description.')).toBeInTheDocument();
    expect(calls.some((call) => call.method === 'POST')).toBe(false);

    await user().selectOptions(within(dialog).getByLabelText('Type'), 'email');
    await user().type(within(dialog).getByLabelText('Description'), 'Sent the quote');
    await user().type(within(dialog).getByLabelText('Follow up by (optional)'), '2099-02-03');
    await user().click(within(dialog).getByRole('button', { name: 'Log activity' }));

    await waitFor(() => expect(calls.find((call) => call.method === 'POST')).toBeDefined());
    expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
      type: 'email',
      description: 'Sent the quote',
      contact_id: 1,
      follow_up_date: '2099-02-03',
    });
    expect(calls.find((call) => call.method === 'POST')?.body).not.toHaveProperty('deal_id');
  });

  it('logs on a deal with deal_id', async () => {
    const calls = mockApi({ 'GET /activities?deal_id=7': [], 'POST /activities': { status: 201, body: entry(5) } });
    show({ dealId: 7 });
    await user().click(await screen.findByRole('button', { name: 'Log activity' }));

    await user().type(screen.getByLabelText('Description'), 'Called');
    await user().click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Log activity' }));

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({ deal_id: 7, type: 'call' }),
    );
  });

  it('shows the server message for the follow-up beside the field', async () => {
    mockApi({
      'GET /activities?contact_id=1': [],
      'POST /activities': {
        status: 422,
        body: { errors: { follow_up_date: "The follow-up can't be before the activity." } },
      },
    });
    show();
    await user().click(await screen.findByRole('button', { name: 'Log activity' }));
    await user().type(screen.getByLabelText('Description'), 'x');

    await user().click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Log activity' }));

    expect(await screen.findByText("The follow-up can't be before the activity.")).toBeInTheDocument();
  });

  it('edits an entry with its values filled in', async () => {
    const calls = mockApi({
      'GET /activities?contact_id=1': [
        entry(1, { type: 'note', description: 'Old text', follow_up_date: '2099-01-01' }),
      ],
      'PATCH /activities/1': entry(1),
    });
    show();
    await user().click(await screen.findByRole('button', { name: 'Edit note: Old text' }));

    const dialog = screen.getByRole('dialog', { name: 'Edit activity' });
    expect(within(dialog).getByLabelText('Description')).toHaveValue('Old text');
    expect(within(dialog).getByLabelText('Type')).toHaveValue('note');
    expect(within(dialog).getByLabelText('Follow up by (optional)')).toHaveValue('2099-01-01');
    await user().clear(within(dialog).getByLabelText('Description'));
    await user().type(within(dialog).getByLabelText('Description'), 'New text');
    await user().click(within(dialog).getByRole('button', { name: 'Save changes' }));

    await waitFor(() =>
      expect(calls.find((call) => call.method === 'PATCH')?.body).toMatchObject({
        description: 'New text',
        type: 'note',
      }),
    );
  });

  it('deletes an entry only when confirmed', async () => {
    const calls = mockApi({
      'GET /activities?contact_id=1': [entry(1, { description: 'Remove me' })],
      'DELETE /activities/1': { status: 204 },
    });
    show();
    await user().click(await screen.findByRole('button', { name: 'Delete call: Remove me' }));
    expect(calls.some((call) => call.method === 'DELETE')).toBe(false);

    await user().click(screen.getByRole('button', { name: 'Delete call' }));

    await waitFor(() =>
      expect(calls.some((call) => call.method === 'DELETE' && call.path === '/activities/1')).toBe(true),
    );
  });
});
