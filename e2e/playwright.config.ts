import { rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from '@playwright/test';
import { FIXED_NOW } from './today';

const backendPort = 8100;
const frontendPort = 5273;
const repoRoot = path.resolve(import.meta.dirname, '..');

// Start every run from an empty test database. Workers load this file too, so only the main process deletes.
if (!process.env.TEST_WORKER_INDEX) {
  for (const suffix of ['', '-journal', '-wal', '-shm']) {
    rmSync(path.join(repoRoot, 'data', `e2e.db${suffix}`), { force: true });
  }
}

export default defineConfig({
  testDir: import.meta.dirname,
  testMatch: '**/*.spec.ts',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://127.0.0.1:${frontendPort}`,
    channel: 'chrome',
    viewport: { width: 1440, height: 900 },
    timezoneId: 'UTC',
    locale: 'en-US',
    screenshot: 'only-on-failure',
  },
  // Reference screenshots live in e2e/baseline, one per screen. They were taken on Windows with Chrome.
  snapshotPathTemplate: '{testDir}/baseline/{arg}{ext}',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: 'disabled' } },
  outputDir: path.join(repoRoot, 'test-results'),
  webServer: {
    command: 'node scripts/dev.mjs',
    cwd: repoRoot,
    url: `http://127.0.0.1:${frontendPort}/api/health`,
    reuseExistingServer: false,
    // Without this the script is killed outright on Linux and Mac, and the servers it started keep their ports.
    gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
    timeout: 180_000,
    env: {
      BACKEND_PORT: String(backendPort),
      FRONTEND_PORT: String(frontendPort),
      ACCOUNTABLE_DATABASE_URL: 'sqlite:///data/e2e.db',
      ACCOUNTABLE_FIXED_NOW: FIXED_NOW,
    },
  },
});
