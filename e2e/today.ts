/** The date every end-to-end test runs on. The backend (ACCOUNTABLE_FIXED_NOW) and the browser clock are both set to it. */
export const FIXED_NOW = '2026-06-15T12:00:00Z';
export const TODAY = '2026-06-15';

/** A calendar date a number of days from TODAY, as "2026-06-20". */
export function inDays(days: number): string {
  const date = new Date(`${TODAY}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** The end-to-end tests' own database and port, so running them never touches yours. */
export const E2E_DATABASE_URL = 'sqlite:///data/e2e.db';
export const PORT = 8100;
/** The stand-in for OpenRouter (helpers/fakeModel.mjs). */
export const MODEL_PORT = 8101;
