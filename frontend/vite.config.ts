/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

declare const process: { env: Record<string, string | undefined> };

export default defineConfig({
  plugins: [react()],
  server: {
    port: Number(process.env.STATUS_PAGE_PORT ?? 5190),
    strictPort: true,
    proxy: { "/api": `http://127.0.0.1:${process.env.STATUS_API_PORT ?? 8790}` },
  },
  test: { environment: "jsdom" },
});
