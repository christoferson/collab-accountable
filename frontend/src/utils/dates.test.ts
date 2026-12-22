import { describe, expect, it } from 'vitest';
import { formatAgo, formatDate, formatDateTime, todayIso } from './dates';

describe('dates', () => {
  it('shows a calendar date without shifting it for time zones', () => {
    expect(formatDate('2026-06-15')).toBe('15 Jun 2026');
    expect(formatDate('2026-01-01')).toBe('1 Jan 2026');
  });

  it('shows a dash for a missing or invalid date', () => {
    expect(formatDate(null)).toBe('–');
    expect(formatDate(undefined)).toBe('–');
    expect(formatDate('not a date')).toBe('–');
  });

  it("gives today's local date as year-month-day", () => {
    expect(todayIso(new Date(2026, 5, 5, 23, 59))).toBe('2026-06-05');
    expect(todayIso(new Date(2026, 11, 31, 0, 0))).toBe('2026-12-31');
  });

  it('shows a server moment in local time with the time of day', () => {
    const local = new Date(2026, 5, 15, 14, 30).toISOString();
    expect(formatDateTime(local)).toBe('15 Jun 2026, 14:30');
    expect(formatDateTime('nonsense')).toBe('–');
  });

  it('says how long ago something happened', () => {
    const now = new Date(2026, 5, 15, 12, 0);
    expect(formatAgo(new Date(2026, 5, 12, 12, 0).toISOString(), now)).toContain('ago');
    expect(formatAgo(new Date(2026, 5, 15, 11, 59, 40).toISOString(), now)).toBe('just now');
  });
});
