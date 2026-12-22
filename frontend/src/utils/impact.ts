const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

function joinWords(parts: string[]): string {
  if (parts.length <= 1) return parts.join('');
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
}

/** What deleting an organization also removes, e.g. "This also deletes 3 contacts, 4 deals and 12 activities." */
export function organizationImpactText(impact: { contacts: number; deals: number; activities: number }): string {
  const parts: string[] = [];
  if (impact.contacts) parts.push(plural(impact.contacts, 'contact', 'contacts'));
  if (impact.deals) parts.push(plural(impact.deals, 'deal', 'deals'));
  if (impact.activities) parts.push(plural(impact.activities, 'activity', 'activities'));
  return parts.length ? `This also deletes ${joinWords(parts)}.` : 'Nothing else will be deleted.';
}

/** What deleting a contact also does: their activities go, and their deals stay with no main contact. */
export function contactImpactText(impact: { activities: number; deals_cleared: number }): string {
  const parts: string[] = [];
  if (impact.activities) parts.push(`This also deletes ${plural(impact.activities, 'activity', 'activities')}.`);
  if (impact.deals_cleared) {
    const deals = plural(impact.deals_cleared, 'deal', 'deals');
    parts.push(`${deals} will stay, with no main contact.`);
  }
  return parts.length ? parts.join(' ') : 'Nothing else will be deleted.';
}

/** What deleting a deal also removes. */
export function dealImpactText(impact: { activities: number }): string {
  return impact.activities
    ? `This also deletes ${plural(impact.activities, 'activity', 'activities')}.`
    : 'Nothing else will be deleted.';
}
