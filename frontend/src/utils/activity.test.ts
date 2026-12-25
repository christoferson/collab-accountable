import { describe, expect, it } from 'vitest';
import { activityPayload, activitySchema, toLocalInput } from './activity';

const good = { type: 'call', description: 'Talked it over', occurred_at: '2026-06-10T14:30', follow_up_date: '' };

function messages(values: object) {
  const result = activitySchema.safeParse(values);
  return Object.fromEntries((result.error?.issues ?? []).map((issue) => [String(issue.path[0]), issue.message]));
}

describe('activity form rules', () => {
  it('accepts a call with no follow-up', () => {
    expect(activitySchema.safeParse(good).success).toBe(true);
  });

  it('needs a description', () => {
    expect(messages({ ...good, description: '   ' })).toEqual({ description: 'Enter a description.' });
  });

  it('needs a time it happened', () => {
    expect(messages({ ...good, occurred_at: '' })).toEqual({ occurred_at: 'Choose when it happened.' });
  });

  it('refuses a type that is not note, call or email, so a stage change can not be logged by hand', () => {
    expect(messages({ ...good, type: 'stage_change' })).toHaveProperty('type');
  });

  it('refuses a follow-up before the day it happened, and accepts the same day', () => {
    expect(messages({ ...good, follow_up_date: '2026-06-09' })).toEqual({
      follow_up_date: "The follow-up can't be before the activity.",
    });
    expect(activitySchema.safeParse({ ...good, follow_up_date: '2026-06-10' }).success).toBe(true);
  });
});

describe('activity payload', () => {
  it('sends the moment in UTC and an empty follow-up as none', () => {
    const payload = activityPayload(activitySchema.parse({ ...good, description: ' Spoke ' }));

    expect(payload.description).toBe('Spoke');
    expect(payload.follow_up_date).toBeNull();
    expect(payload.occurred_at).toBe(new Date(2026, 5, 10, 14, 30).toISOString());
  });

  it('keeps a follow-up date as a plain date', () => {
    expect(activityPayload(activitySchema.parse({ ...good, follow_up_date: '2026-06-20' })).follow_up_date).toBe(
      '2026-06-20',
    );
  });

  it('shows a server moment in a datetime box in local time', () => {
    expect(toLocalInput(new Date(2026, 5, 10, 9, 5).toISOString())).toBe('2026-06-10T09:05');
  });
});
