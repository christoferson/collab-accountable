import { describe, expect, it } from 'vitest';
import { findMatches } from './match';

const records = {
  organizations: [
    { id: 1, name: 'Northwind Logistics' },
    { id: 2, name: 'Bluebird Health' },
  ],
  contacts: [{ id: 5, name: 'Dana Whitfield', organization_name: 'Northwind Logistics' }],
  deals: [{ id: 9, name: 'Wind farm survey', organization_name: 'Bluebird Health' }],
};

const names = (query: string) =>
  findMatches(query, records).map((group) => [group.title, group.matches.map((match) => match.name)]);

describe('findMatches', () => {
  it('finds any part of a name in any case, grouped in order', () => {
    expect(names('WIND')).toEqual([
      ['Organizations', ['Northwind Logistics']],
      ['Deals', ['Wind farm survey']],
    ]);
    expect(names('  whit ')).toEqual([['Contacts', ['Dana Whitfield']]]);
  });

  it('searches names only, not the organization shown beside a contact or deal', () => {
    expect(names('bluebird')).toEqual([['Organizations', ['Bluebird Health']]]);
  });

  it('gives each match its page, and a contact or deal its organization', () => {
    const [contacts] = findMatches('dana', records);
    expect(contacts.matches).toEqual([
      { to: '/contacts/5', name: 'Dana Whitfield', organization: 'Northwind Logistics' },
    ]);
  });

  it('finds nothing for an empty box', () => {
    expect(names('   ')).toEqual([]);
  });
});
