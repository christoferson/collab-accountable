import { QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../api/queryClient';
import { fakeBoardLayout, pointAt } from '../../test/fakeLayout';
import { mockApi } from '../../test/mockApi';
import { PipelinePage } from './PipelinePage';
import { user } from '../../test/user';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const deal = (id: number, name: string, stage: string, position: number, extra = {}) => ({
  id,
  name,
  organization_id: 1,
  organization_name: 'Acme',
  contact_id: null,
  contact_name: null,
  stage,
  position,
  value: 1000,
  probability: 10,
  close_date: '2099-01-31',
  ...extra,
});

const board = () => [
  deal(1, 'Alpha', 'new', 0),
  deal(2, 'Bravo', 'new', 1, { close_date: '2020-01-01' }),
  deal(3, 'Charlie', 'qualified', 0, { value: 3000, probability: 25 }),
];

/** Lets the drag library finish measuring and reacting before the next move. */
const settle = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 30)));

function show() {
  fakeBoardLayout();
  render(
    <QueryClientProvider client={createQueryClient()}>
      <MemoryRouter>
        <PipelinePage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

/** A server that holds the board and takes every move, so the refetch after a move agrees with it. */
function mockBoard(moveHandler?: () => unknown) {
  let deals = board();
  return mockApi({
    'GET /deals': () => deals,
    ...Object.fromEntries(
      deals.map((each) => [
        `POST /deals/${each.id}/move`,
        (body: unknown) => {
          if (moveHandler) return moveHandler();
          const { stage, index } = body as { stage: string; index: number };
          const others = deals.filter((d) => d.id !== each.id);
          const column = others.filter((d) => d.stage === stage).sort((a, b) => a.position - b.position);
          column.splice(index, 0, { ...each, stage });
          deals = [...others.filter((d) => d.stage !== stage), ...column.map((d, position) => ({ ...d, position }))];
          return {};
        },
      ]),
    ),
  });
}

// Found by label rather than by role: a role search reads every element's style, which is slow on a full board.
const column = (name: string) => screen.getByLabelText(name, { selector: 'section' });
const cardNames = (name: string) =>
  within(column(name))
    .queryAllByRole('link')
    .map((link) => link.textContent);
const movesSent = (calls: ReturnType<typeof mockApi>) => calls.filter((call) => call.method === 'POST');

async function pickUp(name: string) {
  (await screen.findByLabelText(`${name}, Acme`)).focus();
  await press(' ', 'Space');
}

async function press(key: string, code = key) {
  fireEvent.keyDown(document.activeElement ?? document.body, { key, code });
  await settle();
}

describe('PipelinePage', () => {
  it('shows each deal in its column with the totals and the late count', async () => {
    mockBoard();
    show();

    await screen.findByText('Alpha');
    expect(cardNames('New')).toEqual(['Alpha', 'Bravo']);
    expect(cardNames('Qualified')).toEqual(['Charlie']);
    expect(screen.getByTestId('late-deals')).toHaveTextContent('1');
    expect(screen.getByText('$5,000 USD')).toBeInTheDocument();
    expect(within(column('Won')).getByText('Closed deals')).toBeInTheDocument();
  });

  it('shows the server message and loads the board when retried', async () => {
    let isDown = true;
    mockApi({ 'GET /deals': () => (isDown ? { status: 500, body: { message: 'Down' } } : board()) });
    show();

    await screen.findByText('Down');
    isDown = false;
    await user().click(screen.getByRole('button', { name: /try again|retry/i }));

    expect(await screen.findByText('Alpha')).toBeInTheDocument();
  });

  it('opens a new deal form with the stage of the column fixed', async () => {
    mockApi({ 'GET /deals': board(), 'GET /organizations': [], 'GET /contacts': [] });
    show();

    await user().click(await screen.findByRole('button', { name: 'Add a deal to Proposal' }));

    const dialog = screen.getByRole('dialog', { name: 'New deal' });
    expect(within(dialog).getByLabelText('Stage')).toHaveValue('proposal');
    expect(within(dialog).getByLabelText('Stage')).toBeDisabled();

    await user().click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('moves a card to the next column with the keyboard and sends the move', async () => {
    const calls = mockBoard();
    show();

    await pickUp('Alpha');
    await press('ArrowRight');
    expect(screen.getByRole('status')).toHaveTextContent('Alpha is over Qualified at place 1 of 2.');
    await press(' ', 'Space');

    expect(movesSent(calls)).toEqual([
      { method: 'POST', path: '/deals/1/move', body: { stage: 'qualified', index: 0 } },
    ]);
    await waitFor(() => expect(cardNames('Qualified')).toEqual(['Alpha', 'Charlie']));
    expect(cardNames('New')).toEqual(['Bravo']);
    expect(screen.getByRole('status')).toHaveTextContent('Dropped Alpha in Qualified');
  });

  it('moves a card down within its column with the keyboard', async () => {
    const calls = mockBoard();
    show();

    await pickUp('Alpha');
    await press('ArrowDown');
    await press(' ', 'Space');

    expect(movesSent(calls)[0].body).toEqual({ stage: 'new', index: 1 });
    await waitFor(() => expect(cardNames('New')).toEqual(['Bravo', 'Alpha']));
  });

  it('moves a card into an empty column with the keyboard', async () => {
    const calls = mockBoard();
    show();

    await pickUp('Charlie');
    await press('ArrowRight');
    await press(' ', 'Space');

    expect(movesSent(calls)[0].body).toEqual({ stage: 'proposal', index: 0 });
    await waitFor(() => expect(cardNames('Proposal')).toEqual(['Charlie']));
  });

  it('sends nothing when a move is cancelled, and says the card is back', async () => {
    const calls = mockBoard();
    show();

    await pickUp('Alpha');
    await press('ArrowRight');
    await press('Escape');

    expect(movesSent(calls)).toEqual([]);
    expect(cardNames('New')).toEqual(['Alpha', 'Bravo']);
    expect(screen.getByRole('status')).toHaveTextContent('Moving Alpha was cancelled.');
  });

  it('sends nothing when a card is dropped where it was, or pushed past the first column', async () => {
    const calls = mockBoard();
    show();

    await pickUp('Alpha');
    await press('ArrowLeft');
    await press(' ', 'Space');

    expect(movesSent(calls)).toEqual([]);
    expect(cardNames('New')).toEqual(['Alpha', 'Bravo']);
  });

  it('moves a card to another column with the mouse', async () => {
    const calls = mockBoard();
    show();
    const card = await screen.findByLabelText('Alpha, Acme');

    fireEvent.pointerDown(card, { ...pointAt(0, 0), button: 0, isPrimary: true });
    fireEvent.pointerMove(document, pointAt(0, 1));
    await settle();
    fireEvent.pointerMove(document, pointAt(1, 0));
    await settle();
    fireEvent.pointerUp(document, pointAt(1, 0));
    await settle();

    expect(movesSent(calls)[0].body).toEqual({ stage: 'qualified', index: 0 });
    await waitFor(() => expect(cardNames('Qualified')).toEqual(['Alpha', 'Charlie']));
  });

  it('puts the card back and says why when the server refuses the move, until dismissed', async () => {
    mockBoard(() => ({ status: 409, body: { message: 'This deal is locked.' } }));
    show();

    await pickUp('Alpha');
    await press('ArrowRight');
    await press(' ', 'Space');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Could not move Alpha. It has been put back. This deal is locked.',
    );
    await waitFor(() => expect(cardNames('New')).toEqual(['Alpha', 'Bravo']));
    expect(cardNames('Qualified')).toEqual(['Charlie']);

    await user().click(screen.getByRole('button', { name: 'Dismiss' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
