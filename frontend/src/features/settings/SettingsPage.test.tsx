import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { openApp } from '../../test/recordFixtures';
import { user } from '../../test/user';

afterEach(() => {
  vi.unstubAllGlobals();
  window.localStorage.clear();
});

const start = { company_name: null, cold_after_days: 21, changed_by: null, changed_at: null };
const saved = {
  company_name: 'Kite Works',
  cold_after_days: 10,
  changed_by: 'Sam Reed',
  changed_at: '2026-06-15T12:00:00Z',
};

const nameBox = () => screen.findByRole('textbox', { name: 'Company name' });
const daysBox = () => screen.getByRole('textbox', { name: 'Days before a deal is going cold' });
const save = () => screen.getByRole('button', { name: 'Save' });

/** Opens the page on these answers and returns the saves that were sent. */
function open(handlers: Record<string, unknown>) {
  const calls = mockApi(handlers);
  openApp('/settings');
  return () => calls.filter((call) => call.method === 'PUT');
}

describe('company settings', () => {
  it('shows the saved values and who last changed them', async () => {
    open({ 'GET /settings': saved });

    expect(await nameBox()).toHaveValue('Kite Works');
    expect(daysBox()).toHaveValue('10');
    expect(screen.getByText(/^Last changed by Sam Reed on 15 Jun 2026/)).toBeInTheDocument();
  });

  it('says nothing about changes before anyone has saved', async () => {
    open({ 'GET /settings': start });

    expect(await nameBox()).toHaveValue('');
    expect(daysBox()).toHaveValue('21');
    expect(screen.queryByText(/Last changed/)).toBeNull();
  });

  it.each(['0', '366', '1.5', 'ten', ''])('marks "%s" days beside its box and sends nothing', async (days) => {
    const sent = open({ 'GET /settings': start });
    const person = user();
    await nameBox();

    await person.clear(daysBox());
    if (days) await person.type(daysBox(), days);
    await person.click(save());

    expect(daysBox()).toHaveAccessibleDescription(/Enter a whole number from 1 to 365\./);
    expect(sent()).toEqual([]);
  });

  it('refuses a name over 100 characters', async () => {
    const sent = open({ 'GET /settings': start });
    const person = user();

    await person.click(await nameBox());
    await person.paste('x'.repeat(101));
    await person.click(save());

    expect(await nameBox()).toHaveAccessibleDescription('Use 100 characters or fewer.');
    expect(sent()).toEqual([]);
  });

  it('sends both, then says they are saved, until something is changed again', async () => {
    let current: object = start;
    const sent = open({
      'GET /settings': () => current,
      'PUT /settings': () => (current = saved),
    });
    const person = user();

    await person.type(await nameBox(), '  Kite Works ');
    await person.clear(daysBox());
    await person.type(daysBox(), '10');
    await person.click(save());

    expect(await screen.findByText('Settings saved')).toBeInTheDocument();
    expect(sent().map((call) => call.body)).toEqual([{ company_name: 'Kite Works', cold_after_days: 10 }]);
    expect(await nameBox()).toHaveValue('Kite Works');
    expect(screen.getByText(/^Last changed by Sam Reed/)).toBeInTheDocument();
    expect(save()).toHaveFocus();

    await person.type(daysBox(), '1');
    expect(screen.queryByText('Settings saved')).toBeNull();
  });

  it('cannot be pressed again while it saves', async () => {
    const sent = open({ 'GET /settings': start });
    const answer = vi.mocked(fetch).getMockImplementation()!;
    vi.mocked(fetch).mockImplementation((url, init) =>
      init?.method === 'PUT' ? new Promise<Response>(() => {}) : answer(url, init),
    );
    const person = user();
    await nameBox();

    await person.click(save());
    await person.click(save());

    expect(save()).toHaveAttribute('aria-disabled', 'true');
    expect(vi.mocked(fetch).mock.calls.filter(([, init]) => init?.method === 'PUT')).toHaveLength(1);
    expect(sent()).toEqual([]);
  });

  it('says why a save failed and keeps what was typed', async () => {
    open({ 'GET /settings': start, 'PUT /settings': { status: 500, body: { message: 'No room left.' } } });
    const person = user();

    await person.type(await nameBox(), 'Kite Works');
    await person.click(save());

    expect(await screen.findByRole('alert')).toHaveTextContent('No room left.');
    expect(await nameBox()).toHaveValue('Kite Works');
    expect(screen.queryByText('Settings saved')).toBeNull();
  });

  it('says why the settings could not load', async () => {
    open({ 'GET /settings': { status: 500, body: { message: 'Settings broke.' } } });

    expect(await screen.findByText('Settings broke.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Save' })).toBeNull();
  });
});
