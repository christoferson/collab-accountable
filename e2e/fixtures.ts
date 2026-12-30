import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { expect, test as base, type APIRequestContext, type Page } from '@playwright/test';
import { E2E_DATABASE_URL, FIXED_NOW } from './today';

const repoRoot = path.resolve(import.meta.dirname, '..');

/** Puts the test database back to the sample data, so no test depends on what another one changed. */
function resetDatabase() {
  execFileSync('uv', ['run', 'python', '-m', 'backend.app.seed.cli'], {
    cwd: repoRoot,
    env: { ...process.env, DATABASE_URL: E2E_DATABASE_URL, ACCOUNTABLE_FIXED_NOW: FIXED_NOW },
    stdio: 'pipe',
  });
}

/** A token for one of the made-up teammates. */
async function tokenFor(request: APIRequestContext, email: string): Promise<string> {
  const response = await request.post('/api/test/sign-in', { data: { email } });
  return ((await response.json()) as { token: string }).token;
}

/** Signs the browser in before the app loads. Once per tab, so signing out in a test stays signed out. */
async function signBrowserIn(page: Page, token: string) {
  await page.addInitScript((value) => {
    if (sessionStorage.getItem('e2e-signed-in')) return;
    localStorage.setItem('accountable-test-token', value);
    sessionStorage.setItem('e2e-signed-in', 'yes');
  }, token);
}

interface Options {
  /** Console messages a test expects, such as the browser noting a 409 it provoked on purpose. */
  allowedConsoleErrors: RegExp[];
  /** Who the browser starts signed in as, or null to start signed out. */
  signedInAs: string | null;
}

// Every test fails if the browser console shows an error.
export const test = base.extend<Options & { api: APIRequestContext }>({
  allowedConsoleErrors: [[], { option: true }],
  signedInAs: ['dana@example.com', { option: true }],
  // Requests made by a test itself, signed in as Dana.
  api: async ({ playwright, request, baseURL }, provide) => {
    const headers = { Authorization: `Bearer ${await tokenFor(request, 'dana@example.com')}` };
    const api = await playwright.request.newContext({ baseURL, extraHTTPHeaders: headers });
    await provide(api);
    await api.dispose();
  },
  page: async ({ page, request, allowedConsoleErrors, signedInAs }, provide) => {
    resetDatabase();
    if (signedInAs) await signBrowserIn(page, await tokenFor(request, signedInAs));
    // The browser agrees with the backend about what day it is.
    await page.clock.setFixedTime(new Date(FIXED_NOW));
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && !allowedConsoleErrors.some((allowed) => allowed.test(message.text())))
        errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(String(error)));
    await provide(page);
    expect(errors, 'browser console errors').toEqual([]);
  },
});

export { expect };
