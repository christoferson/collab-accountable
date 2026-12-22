import { describe, expect, it } from 'vitest';
import { isLate } from './late';

const today = '2026-06-15';

describe('isLate', () => {
  it('is late when an open deal is past its close date', () => {
    for (const stage of ['new', 'qualified', 'proposal', 'negotiation'] as const) {
      expect(isLate({ stage, close_date: '2026-06-14' }, today)).toBe(true);
    }
  });

  it('is not late on the close date itself or before it', () => {
    expect(isLate({ stage: 'new', close_date: '2026-06-15' }, today)).toBe(false);
    expect(isLate({ stage: 'new', close_date: '2026-07-01' }, today)).toBe(false);
  });

  it('is never late once the deal is Won or Lost', () => {
    expect(isLate({ stage: 'won', close_date: '2026-01-01' }, today)).toBe(false);
    expect(isLate({ stage: 'lost', close_date: '2026-01-01' }, today)).toBe(false);
  });

  it('compares across a month and year boundary', () => {
    expect(isLate({ stage: 'new', close_date: '2025-12-31' }, '2026-01-01')).toBe(true);
    expect(isLate({ stage: 'new', close_date: '2026-02-01' }, '2026-01-31')).toBe(false);
  });
});
