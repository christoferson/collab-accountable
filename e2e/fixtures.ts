import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { expect, test as base } from '@playwright/test';

const repoRoot = path.resolve(import.meta.dirname, '..');

/** Puts the test database back to the sample data, so no test depends on what another one changed. */
function resetDatabase() {
  execFileSync('uv', ['run', 'python', '-m', 'backend.app.seed.cli'], {
    cwd: repoRoot,
    env: { ...process.env, ACCOUNTABLE_DATABASE_URL: 'sqlite:///data/e2e.db' },
    stdio: 'pipe',
  });
}

// Every test fails if the browser console shows an error.
export const test = base.extend<{ allowedConsoleErrors: RegExp[] }>({
  // Console messages a test expects, such as the browser noting a 409 it provoked on purpose.
  allowedConsoleErrors: [[], { option: true }],
  page: async ({ page, allowedConsoleErrors }, use) => {
    resetDatabase();
    const errors: string[] = [];
    page.on('console', (message) => {
      if (message.type() === 'error' && !allowedConsoleErrors.some((allowed) => allowed.test(message.text()))) errors.push(message.text());
    });
    page.on('pageerror', (error) => errors.push(String(error)));
    await use(page);
    expect(errors, 'browser console errors').toEqual([]);
  },
});

export { expect };
