import { describe, expect, it } from 'vitest';
import { contactPayload, contactSchema } from './contacts/schema';
import { dealPayload, dealSchema, usualProbability } from './deals/schema';
import { organizationPayload, organizationSchema } from './organizations/schema';

function messages(result: { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } }) {
  return Object.fromEntries((result.error?.issues ?? []).map((issue) => [String(issue.path[0]), issue.message]));
}

describe('organization form', () => {
  it('needs a name', () => {
    expect(messages(organizationSchema.safeParse({ name: '  ', website: '', industry: '', notes: '' }))).toEqual({
      name: 'Enter a name.',
    });
  });

  it('turns empty optional boxes into no value and trims the rest', () => {
    const values = organizationSchema.parse({ name: ' Acme ', website: '', industry: ' Retail ', notes: '' });

    expect(organizationPayload(values)).toEqual({ name: 'Acme', website: null, industry: 'Retail', notes: null });
  });
});

describe('contact form', () => {
  const good = { name: 'Ada', organization_id: '3', status: 'lead', email: '', phone: '', job_title: '' };

  it('accepts a minimal contact and sends numbers as numbers', () => {
    expect(contactPayload(contactSchema.parse(good))).toEqual({
      name: 'Ada',
      organization_id: 3,
      status: 'lead',
      email: null,
      phone: null,
      job_title: null,
    });
  });

  it('needs a name and an organization', () => {
    expect(messages(contactSchema.safeParse({ ...good, name: '', organization_id: '' }))).toEqual({
      name: 'Enter a name.',
      organization_id: 'Choose an organization.',
    });
  });

  it('checks the email only when there is one', () => {
    expect(contactSchema.safeParse({ ...good, email: 'ada@example.com' }).success).toBe(true);
    expect(messages(contactSchema.safeParse({ ...good, email: 'ada' }))).toEqual({
      email: 'Enter an email address such as name@example.com.',
    });
  });

  it('refuses an unknown status', () => {
    expect(messages(contactSchema.safeParse({ ...good, status: 'vip' }))).toHaveProperty('status');
  });
});

describe('deal form', () => {
  const good = {
    name: 'Big deal',
    organization_id: '1',
    contact_id: '',
    stage: 'proposal',
    value: '5000',
    probability: '45',
    close_date: '2026-07-01',
  };

  it('accepts a good deal and sends numbers as numbers, with no main contact when blank', () => {
    expect(dealPayload(dealSchema.parse(good))).toEqual({
      name: 'Big deal',
      organization_id: 1,
      contact_id: null,
      stage: 'proposal',
      value: 5000,
      probability: 45,
      close_date: '2026-07-01',
    });
    expect(dealPayload(dealSchema.parse({ ...good, contact_id: '7' })).contact_id).toBe(7);
  });

  it('gives a message for each bad field', () => {
    const result = dealSchema.safeParse({
      ...good,
      name: '',
      organization_id: '',
      value: '-5',
      probability: '101',
      close_date: '',
    });

    expect(messages(result)).toEqual({
      name: 'Enter a name.',
      organization_id: 'Choose an organization.',
      value: 'Enter a whole number of US dollars, 0 or more.',
      probability: 'Enter a probability from 0 to 100.',
      close_date: 'Choose a close date.',
    });
  });

  it('refuses cents and text in the value', () => {
    expect(messages(dealSchema.safeParse({ ...good, value: '10.50' }))).toHaveProperty('value');
    expect(messages(dealSchema.safeParse({ ...good, value: 'lots' }))).toHaveProperty('value');
  });

  it('accepts the edges of the probability and a value of 0', () => {
    expect(dealSchema.safeParse({ ...good, probability: '0', value: '0' }).success).toBe(true);
    expect(dealSchema.safeParse({ ...good, probability: '100' }).success).toBe(true);
    expect(dealSchema.safeParse({ ...good, probability: '-1' }).success).toBe(false);
  });

  it("starts the probability at the stage's usual value", () => {
    expect(
      ['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'].map((s) => usualProbability(s as 'new')),
    ).toEqual(['5', '20', '45', '70', '100', '0']);
  });
});
