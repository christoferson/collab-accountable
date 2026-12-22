import { describe, expect, it } from 'vitest';
import { contactImpactText, dealImpactText, organizationImpactText } from './impact';

describe('delete impact text', () => {
  it('lists what deleting an organization removes, with counts', () => {
    expect(organizationImpactText({ contacts: 3, deals: 4, activities: 12 })).toBe(
      'This also deletes 3 contacts, 4 deals and 12 activities.',
    );
  });

  it('uses the singular for one and leaves out zero', () => {
    expect(organizationImpactText({ contacts: 1, deals: 0, activities: 1 })).toBe(
      'This also deletes 1 contact and 1 activity.',
    );
    expect(organizationImpactText({ contacts: 0, deals: 2, activities: 0 })).toBe('This also deletes 2 deals.');
  });

  it('says so when nothing else goes', () => {
    expect(organizationImpactText({ contacts: 0, deals: 0, activities: 0 })).toBe('Nothing else will be deleted.');
    expect(dealImpactText({ activities: 0 })).toBe('Nothing else will be deleted.');
    expect(contactImpactText({ activities: 0, deals_cleared: 0 })).toBe('Nothing else will be deleted.');
  });

  it("says a contact's deals stay with no main contact", () => {
    expect(contactImpactText({ activities: 2, deals_cleared: 1 })).toBe(
      'This also deletes 2 activities. 1 deal will stay, with no main contact.',
    );
    expect(contactImpactText({ activities: 0, deals_cleared: 3 })).toBe('3 deals will stay, with no main contact.');
  });

  it('lists what deleting a deal removes', () => {
    expect(dealImpactText({ activities: 5 })).toBe('This also deletes 5 activities.');
  });
});
