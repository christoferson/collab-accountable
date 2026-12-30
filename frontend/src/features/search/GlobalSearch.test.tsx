import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { mockApi } from '../../test/mockApi';
import { contactRow, dealRow, openApp, organizationRow } from '../../test/recordFixtures';
import { user } from '../../test/user';

const lists = {
  'GET /organizations': [organizationRow(1, 'Northwind Logistics')],
  'GET /contacts': [contactRow(5, 'Wendy North', { organization_name: 'Northwind Logistics' })],
  'GET /deals': [dealRow(9, 'North depot fit-out', { organization_name: 'Bluebird Health' })],
};

/** Opens a page that loads nothing of its own, and types into the search box. */
async function search(text: string, api: Record<string, unknown> = lists) {
  const calls = mockApi(api);
  const router = openApp('/nowhere');
  const person = user();
  const box = await screen.findByRole('combobox', { name: 'Search everything' });
  await person.type(box, text);
  return { calls, router, person, box };
}

const option = (name: RegExp) => screen.getByRole('option', { name });

describe('GlobalSearch', () => {
  it('lists matches in three groups, with the organization of a contact or deal', async () => {
    await search('north');

    const groups = await screen.findAllByRole('group');
    expect(groups.map((group) => group.getAttribute('aria-label'))).toEqual(['Organizations', 'Contacts', 'Deals']);
    expect(within(groups[1]).getByRole('option')).toHaveTextContent('Wendy NorthNorthwind Logistics');
    expect(within(groups[2]).getByRole('option')).toHaveTextContent('North depot fit-outBluebird Health');
    expect(screen.getByRole('status')).toHaveTextContent('3 matches');
  });

  it('says so when nothing matches', async () => {
    await search('zzz');

    expect(await screen.findByRole('status')).toHaveTextContent('No matches');
    expect(screen.queryByRole('option')).toBeNull();
  });

  it('asks for no records until something is typed', async () => {
    const calls = mockApi(lists);
    openApp('/nowhere');
    await screen.findByRole('combobox', { name: 'Search everything' });

    expect(calls).toEqual([]);
  });

  it('opens a match chosen with the arrow keys and Enter, and clears the box', async () => {
    const { router, person, box } = await search('north');
    await screen.findByRole('listbox');
    expect(option(/^Northwind/)).toHaveAttribute('aria-selected', 'true');

    await person.keyboard('{ArrowDown}');
    expect(option(/^Wendy/)).toHaveAttribute('aria-selected', 'true');
    expect(box).toHaveAttribute('aria-activedescendant', option(/^Wendy/).id);
    await person.keyboard('{Enter}');

    expect(router.state.location.pathname).toBe('/contacts/5');
    await waitFor(() => expect(screen.getByRole('combobox', { name: 'Search everything' })).toHaveValue(''));
  });

  it('goes round from the first match to the last', async () => {
    const { person } = await search('north');
    await screen.findByRole('listbox');

    await person.keyboard('{ArrowUp}');

    expect(option(/^North depot/)).toHaveAttribute('aria-selected', 'true');
  });

  it('opens a match that is clicked', async () => {
    const { router, person } = await search('depot');

    await person.click(await screen.findByRole('option', { name: /^North depot/ }));

    expect(router.state.location.pathname).toBe('/deals/9');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('closes the list on Escape and opens it again on typing', async () => {
    const { person, box } = await search('north');
    await screen.findByRole('listbox');

    await person.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(box).toHaveAttribute('aria-expanded', 'false');

    await person.keyboard('w');
    expect(await screen.findByRole('listbox')).toBeInTheDocument();
  });

  it('closes the list when the focus leaves the box', async () => {
    const { person } = await search('north');
    await screen.findByRole('listbox');

    await person.tab();

    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('says so when the records cannot load', async () => {
    await search('north', {});

    expect(await screen.findByText('Could not search. Try again.')).toBeInTheDocument();
  });
});
