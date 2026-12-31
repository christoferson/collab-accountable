import { screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { openApp } from '../../test/recordFixtures';
import { user } from '../../test/user';
import { EXAMPLES } from './CopilotPanel';

const reply = (extra = {}) => ({ transcript: [], answer: null, card: null, looked_up: [], saved: false, ...extra });
const card = { title: 'Move deal: Fleet tracking', rows: [{ label: 'Stage', value: 'Won' }] };

const lists = { 'GET /organizations': [], 'GET /contacts': [], 'GET /deals': [] };
const ready = { ...lists, 'GET /copilot': { available: true, reason: null } };

async function openPanel(handlers: Record<string, unknown> = {}) {
  const calls = mockApi({ ...ready, ...handlers });
  const person = user();
  const router = openApp('/organizations');
  await person.click(await screen.findByRole('button', { name: 'Copilot' }));
  const panel = screen.getByRole('complementary', { name: 'Copilot' });
  const box = within(panel).getByRole('textbox', { name: 'Message to the Copilot' });
  const sent = () => calls.filter((call) => call.path === '/copilot/messages').map((call) => call.body);
  return { person, router, panel, box, sent };
}

const panelNow = () => screen.queryByRole('complementary', { name: 'Copilot' });

afterEach(() => vi.unstubAllGlobals());

describe('the Copilot panel', () => {
  it('opens and closes from its button, its close button and Escape', async () => {
    const { person, box } = await openPanel();
    expect(box).toHaveFocus();

    await person.keyboard('{Escape}');
    expect(panelNow()).not.toBeInTheDocument();

    await person.click(screen.getByRole('button', { name: 'Copilot' }));
    await person.click(screen.getByRole('button', { name: 'Close the Copilot' }));
    expect(panelNow()).not.toBeInTheDocument();

    await person.click(screen.getByRole('button', { name: 'Copilot' }));
    await person.click(screen.getByRole('button', { name: 'Copilot' }));
    expect(panelNow()).not.toBeInTheDocument();
  });

  it('still closes on Escape after the example that was clicked has gone', async () => {
    const { person, panel } = await openPanel({ 'POST /copilot/messages': reply({ answer: 'Here.' }) });
    await person.click(within(panel).getByRole('button', { name: EXAMPLES[0] }));
    await within(panel).findByText('Here.');
    expect(document.body).toHaveFocus();

    await person.keyboard('{Escape}');

    expect(panelNow()).not.toBeInTheDocument();
  });

  it('stays open when Escape closes something else, and gives the focus back to its button when it closes', async () => {
    const { person } = await openPanel();
    await person.click(screen.getByRole('button', { name: 'Account of Dana Lee' }));
    await person.keyboard('{Escape}');
    expect(panelNow()).toBeInTheDocument();

    await person.click(screen.getByRole('button', { name: 'Close the Copilot' }));

    expect(screen.getByRole('button', { name: 'Copilot' })).toHaveFocus();
  });

  it('sends on Enter, not on Shift and Enter, and shows the answer with what was looked up', async () => {
    const answer = reply({ answer: 'Two deals.', looked_up: ['deals going cold'] });
    const { person, panel, box, sent } = await openPanel({ 'POST /copilot/messages': answer });

    await person.type(box, 'Cold{Shift>}{Enter}{/Shift}deals?');
    expect(sent()).toEqual([]);
    await person.keyboard('{Enter}');

    expect(await within(panel).findByText('Two deals.')).toBeInTheDocument();
    expect(within(panel).getByText('Looked up: deals going cold')).toBeInTheDocument();
    expect(sent()).toEqual([{ transcript: [], message: 'Cold\ndeals?' }]);
    expect(box).toHaveValue('');
  });

  it('says it is thinking and sends nothing more until the answer is in', async () => {
    // An answer that never comes.
    const never = () => new Promise(() => {});
    const { person, panel, box, sent } = await openPanel({ 'POST /copilot/messages': never });

    await person.type(box, 'One{Enter}Two{Enter}');

    expect(within(panel).getByRole('status')).toHaveTextContent('Thinking');
    expect(within(panel).getByRole('button', { name: 'Send' })).toBeDisabled();
    expect(sent()).toEqual([{ transcript: [], message: 'One' }]);
    expect(box).toHaveValue('Two');
  });

  it('offers three examples that can be clicked', async () => {
    const { person, panel, sent } = await openPanel({ 'POST /copilot/messages': reply({ answer: 'Here.' }) });
    expect(EXAMPLES).toHaveLength(3);

    await person.click(within(panel).getByRole('button', { name: EXAMPLES[0] }));

    expect(await within(panel).findByText('Here.')).toBeInTheDocument();
    expect(sent()).toEqual([{ transcript: [], message: EXAMPLES[0] }]);
  });

  it('keeps the conversation across closing and changing page, until a new one is started', async () => {
    const transcript = [{ role: 'user', content: 'Hello' }];
    const answer = reply({ answer: 'Hi.', transcript });
    const { person, router, panel, box, sent } = await openPanel({ 'POST /copilot/messages': answer });
    await person.type(box, 'Hello{Enter}');
    await within(panel).findByText('Hi.');

    await person.keyboard('{Escape}');
    await router.navigate('/contacts');
    await screen.findByRole('heading', { level: 1, name: 'Contacts' });
    await person.click(screen.getByRole('button', { name: 'Copilot' }));
    expect(screen.getByText('Hi.')).toBeInTheDocument();
    await person.type(screen.getByRole('textbox', { name: 'Message to the Copilot' }), 'More{Enter}');
    expect(sent()[1]).toEqual({ transcript, message: 'More' });

    await person.click(screen.getByRole('button', { name: 'New conversation' }));
    expect(screen.queryByText('Hi.')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: EXAMPLES[0] })).toBeInTheDocument();
  });

  it('shows bold and lists in an answer, not the marks for them', async () => {
    const answer = 'Going cold:\n\n- **Project bidding suite**, quiet 38 days\n- Case tracking';
    const { person, panel, box } = await openPanel({ 'POST /copilot/messages': reply({ answer }) });

    await person.type(box, 'Hi{Enter}');

    const items = await within(panel).findAllByRole('listitem');
    expect(items.map((item) => item.textContent)).toEqual(['Project bidding suite, quiet 38 days', 'Case tracking']);
    expect(within(panel).getByText('Project bidding suite').tagName).toBe('STRONG');
    expect(panel).not.toHaveTextContent('**');
  });

  it('turns no link, image or markup in an answer into anything that can be clicked or loaded', async () => {
    const answer =
      '[a link](http://evil.invalid) ![a picture](http://evil.invalid/a.png) <http://evil.invalid/c> ' +
      '<img src="http://evil.invalid/b.png">';
    const { person, panel, box } = await openPanel({ 'POST /copilot/messages': reply({ answer }) });

    await person.type(box, 'Hi{Enter}');

    expect(await within(panel).findByText(/a link/)).toBeInTheDocument();
    expect(within(panel).queryByRole('link')).not.toBeInTheDocument();
    expect(panel.querySelector('img, a, iframe, script')).toBeNull();
  });

  it('shows what the person typed exactly as typed', async () => {
    const { person, panel, box } = await openPanel({ 'POST /copilot/messages': reply({ answer: 'Ok.' }) });

    await person.type(box, 'Find **this**{Enter}');

    expect(await within(panel).findByText('Find **this**')).toBeInTheDocument();
  });

  it.each([
    ['Confirm', 'confirm', reply({ saved: true, answer: 'Done.' }), 'Done.'],
    ['Cancel', 'cancel', reply({ answer: 'Cancelled.' }), 'Cancelled.'],
  ])('sends what the card button "%s" stands for', async (button, decision, after, shown) => {
    const transcript = [{ role: 'user', content: 'Win it' }];
    const { person, panel, box, sent } = await openPanel({
      'POST /copilot/messages': (body: unknown) =>
        (body as { decision?: string }).decision ? after : reply({ card, transcript }),
    });
    await person.type(box, 'Win it{Enter}');
    const change = await within(panel).findByRole('region', { name: 'Change to confirm' });
    expect(change).toHaveTextContent('Move deal: Fleet trackingStageWon');

    await person.click(within(change).getByRole('button', { name: button }));

    expect(await within(panel).findByText(shown)).toBeInTheDocument();
    expect(within(panel).queryByText('Saved.') !== null).toBe(decision === 'confirm');
    expect(sent()[1]).toEqual({ transcript, decision });
    expect(within(panel).queryByRole('region', { name: 'Change to confirm' })).not.toBeInTheDocument();
  });

  it('shows what went wrong and keeps what was typed', async () => {
    const limit = { status: 429, body: { message: 'The free limit is reached. Try again later.' } };
    const { person, panel, box } = await openPanel({ 'POST /copilot/messages': limit });

    await person.type(box, 'Hello{Enter}');

    expect(await within(panel).findByRole('alert')).toHaveTextContent('The free limit is reached.');
    expect(box).toHaveValue('Hello');
  });

  it('says why it cannot be used, and sends nothing', async () => {
    const off = { available: false, reason: 'The Copilot needs an OpenRouter key.' };
    const { person, panel, box, sent } = await openPanel({ 'GET /copilot': off });

    expect(await within(panel).findByRole('alert')).toHaveTextContent(off.reason);
    await person.type(box, 'Hello{Enter}');

    expect(sent()).toEqual([]);
    expect(within(panel).getByRole('button', { name: 'Send' })).toBeDisabled();
  });
});
