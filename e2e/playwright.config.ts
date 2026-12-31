import { rmSync } from 'node:fs';
import path from 'node:path';
import { defineConfig } from '@playwright/test';
import { E2E_DATABASE_URL, FIXED_NOW, MODEL_PORT, PORT } from './today';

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
    baseURL: `http://127.0.0.1:${PORT}`,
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
  // The app is built and served as Render and `npm start` serve it, but with the test sign-in and its own database.
  webServer: [
    // The Copilot's model is a stand-in, so no test calls a real one.
    {
      command: `node e2e/helpers/fakeModel.mjs ${MODEL_PORT}`,
      cwd: repoRoot,
      url: `http://127.0.0.1:${MODEL_PORT}`,
      reuseExistingServer: false,
    },
    {
      command: 'npm run build && uv run python -m backend.app',
      cwd: repoRoot,
      url: `http://127.0.0.1:${PORT}/api/health`,
      reuseExistingServer: false,
      // Without this the server is killed outright on Linux and Mac, and keeps its port.
      gracefulShutdown: { signal: 'SIGTERM', timeout: 5000 },
      timeout: 180_000,
      env: {
        ACCOUNTABLE_SERVE_APP: '1',
        ACCOUNTABLE_PORT: String(PORT),
        ACCOUNTABLE_HOST: '127.0.0.1',
        ACCOUNTABLE_TEST_SIGN_IN: '1',
        ACCOUNTABLE_FIXED_NOW: FIXED_NOW,
        DATABASE_URL: E2E_DATABASE_URL,
        // Made up, and they win over anything in the shell that runs the tests.
        OPENROUTER_API_KEY: 'test-key',
        OPENROUTER_MODEL: 'openrouter/free',
        ACCOUNTABLE_OPENROUTER_URL: `http://127.0.0.1:${MODEL_PORT}`,
      },
    },
  ],
});
