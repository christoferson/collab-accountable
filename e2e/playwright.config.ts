import { defineConfig } from "@playwright/test";

// Ports and a database of its own, so a running copy of the app is left alone.
export default defineConfig({
  testDir: ".",
  outputDir: "../test-results",
  timeout: 60_000,
  expect: { timeout: 20_000 },
  use: { baseURL: "http://localhost:5191", channel: "chrome" },
  webServer: [
    {
      command: "node stand-in.mjs",
      url: "http://127.0.0.1:8799/page",
      reuseExistingServer: false,
    },
    {
      command:
        "uv run --directory backend python -m status_app.seed --yes && uv run --directory backend uvicorn status_app.main:app --port 8791",
      cwd: "..",
      url: "http://127.0.0.1:8791/api/health",
      reuseExistingServer: false,
      timeout: 180_000,
      env: {
        STATUS_DB: "e2e/.data/e2e.db",
        STATUS_SERVICES_FILE: "e2e/services.json",
        STATUS_INTERVAL_SECONDS: "1",
      },
    },
    {
      command: "node ../node_modules/vite/bin/vite.js",
      cwd: "../frontend",
      url: "http://localhost:5191",
      reuseExistingServer: false,
      env: { STATUS_PAGE_PORT: "5191", STATUS_API_PORT: "8791", VITE_REFRESH_MS: "1000" },
    },
  ],
});
