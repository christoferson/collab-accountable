import { screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { openApp } from '../../test/recordFixtures';
import { user } from '../../test/user';
import { THEME_KEY } from '../../utils/theme';

afterEach(() => {
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});

/** Opens a page that loads nothing of its own, then the menu under the initials. */
async function openMenu(api: Record<string, unknown> = {}, name = 'Dana Lee') {
  mockApi(api);
  openApp('/nowhere');
  const person = user();
  const initials = await screen.findByRole('button', { name: `Account of ${name}` });
  await person.click(initials);
  return { person, initials };
}

const choice = (name: string) => screen.getByRole('radio', { name });
const signOut = () => screen.queryByRole('button', { name: 'Sign out' });

describe('UserMenu', () => {
  it('shows the initials, and in the menu the name, email, theme choice and sign out', async () => {
    const { initials } = await openMenu();

    expect(initials).toHaveTextContent('DL');
    expect(screen.getByText('Dana Lee')).toBeInTheDocument();
    expect(screen.getByText('dana@example.com')).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
    expect(choice('Light')).toBeChecked();
    expect(signOut()).toBeInTheDocument();
  });

  it('shows an email once for someone with no name', async () => {
    const sam = { name: 'sam@example.com', email: 'sam@example.com', initials: 'S' };

    await openMenu({ 'GET /me': sam }, 'sam@example.com');

    expect(screen.getAllByText('sam@example.com')).toHaveLength(1);
  });

  it('applies and remembers the chosen theme', async () => {
    const { person } = await openMenu();

    await person.click(choice('Dark'));

    expect(choice('Dark')).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(window.localStorage.getItem(THEME_KEY)).toBe('dark');
  });

  it('starts on the saved choice', async () => {
    window.localStorage.setItem(THEME_KEY, 'system');

    await openMenu();

    expect(choice('System')).toBeChecked();
  });

  it('chooses a theme with the keyboard', async () => {
    const { person } = await openMenu();

    await person.tab();
    expect(choice('Light')).toHaveFocus();
    await person.keyboard('{ArrowRight}');

    expect(choice('Dark')).toBeChecked();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('closes with Escape and gives the focus back to the initials', async () => {
    const { person, initials } = await openMenu();
    await person.tab();

    await person.keyboard('{Escape}');

    expect(signOut()).toBeNull();
    expect(initials).toHaveFocus();
  });

  it.each(['Company settings', 'Import from HubSpot'])(
    'opens %s, closes and gives the focus back to the initials',
    async (name) => {
      const { person, initials } = await openMenu();

      await person.click(screen.getByRole('link', { name }));

      expect(await screen.findByRole('heading', { level: 1, name })).toBeInTheDocument();
      expect(signOut()).toBeNull();
      expect(initials).toHaveFocus();
    },
  );

  it('closes on a click elsewhere, but not on a click inside', async () => {
    const { person } = await openMenu();

    await person.click(screen.getByText('dana@example.com'));
    expect(signOut()).toBeInTheDocument();
    await person.click(document.body);

    expect(signOut()).toBeNull();
  });
});
