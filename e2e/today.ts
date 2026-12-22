/** The date every end-to-end test runs on. The backend (ACCOUNTABLE_FIXED_NOW) and the browser clock are both set to it. */
export const FIXED_NOW = '2026-06-15T12:00:00Z';
export const TODAY = '2026-06-15';

/** A calendar date a number of days from TODAY, as "2026-06-20". */
export function inDays(days: number): string {
  const date = new Date(`${TODAY}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
