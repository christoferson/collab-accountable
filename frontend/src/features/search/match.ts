interface Named {
  id: number;
  name: string;
}

interface InOrganization extends Named {
  organization_name: string;
}

export interface Records {
  organizations: readonly Named[];
  contacts: readonly InOrganization[];
  deals: readonly InOrganization[];
}

export interface Match {
  /** The record's page. */
  to: string;
  name: string;
  organization?: string;
}

export interface Group {
  title: 'Organizations' | 'Contacts' | 'Deals';
  matches: Match[];
}

/** The records whose name holds the query, in any case. Groups with no match are left out. */
export function findMatches(query: string, records: Records): Group[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return [];

  const matching = <T extends Named>(list: readonly T[]) =>
    list.filter((record) => record.name.toLowerCase().includes(needle));
  const inOrganization = (section: string) => (record: InOrganization) => ({
    to: `/${section}/${record.id}`,
    name: record.name,
    organization: record.organization_name,
  });

  const groups: Group[] = [
    {
      title: 'Organizations',
      matches: matching(records.organizations).map(({ id, name }) => ({ to: `/organizations/${id}`, name })),
    },
    { title: 'Contacts', matches: matching(records.contacts).map(inOrganization('contacts')) },
    { title: 'Deals', matches: matching(records.deals).map(inOrganization('deals')) },
  ];
  return groups.filter((group) => group.matches.length > 0);
}
