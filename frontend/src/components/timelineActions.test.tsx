import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../test/mockApi';
import { dealDetail, openApp } from '../test/recordFixtures';

afterEach(() => vi.unstubAllGlobals());

const entry = {
  id: 3,
  type: 'call',
  contact_id: null,
  deal_id: 9,
  description: 'Rang them',
  occurred_at: '2026-06-10T12:00:00Z',
  follow_up_date: '2099-01-01',
  done: false,
  contact_name: null,
  deal_name: 'Big deal',
  overdue: false,
};

const page = { 'GET /deals/9': dealDetail(), 'GET /activities?deal_id=9': [entry] };
const refusal = { status: 409, body: { message: 'That entry changed.' } };

describe('timeline on a deal page', () => {
  it('logs a new activity against the deal', async () => {
    const calls = mockApi({ ...page, 'POST /activities': entry });
    openApp('/deals/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Log activity' }));
    await userEvent.type(screen.getByLabelText('Description'), 'Sent the quote');

    await userEvent.click(screen.getAllByRole('button', { name: 'Log activity' }).at(-1)!);

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(calls.find((call) => call.method === 'POST')?.body).toMatchObject({
      deal_id: 9,
      description: 'Sent the quote',
    });
  });

  it("shows the server's message when an edit is refused, and closes on cancel", async () => {
    mockApi({ ...page, 'PATCH /activities/3': refusal });
    openApp('/deals/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Edit call: Rang them' }));

    await userEvent.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That entry changed.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says why a follow up could not be marked done', async () => {
    mockApi({ ...page, 'PATCH /activities/3': refusal });
    openApp('/deals/9');

    await userEvent.click(await screen.findByRole('checkbox', { name: 'Mark done: Rang them' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That entry changed.');
  });

  it('says why an entry could not be deleted, and closes on cancel', async () => {
    mockApi({ ...page, 'DELETE /activities/3': refusal });
    openApp('/deals/9');
    await userEvent.click(await screen.findByRole('button', { name: 'Delete call: Rang them' }));

    await userEvent.click(screen.getByRole('button', { name: 'Delete call' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('That entry changed.');
    await userEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('loads the timeline after trying again when it first failed', async () => {
    let attempts = 0;
    mockApi({ ...page, 'GET /activities?deal_id=9': () => (++attempts === 1 ? { status: 500, body: {} } : [entry]) });
    openApp('/deals/9');
    await screen.findByText('Could not load the timeline.');

    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));

    expect(await screen.findByText('Rang them')).toBeInTheDocument();
  });
});
