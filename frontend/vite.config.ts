import path from 'node:path';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const frontendDir = fileURLToPath(new URL('.', import.meta.url));
const repoRoot = fileURLToPath(new URL('..', import.meta.url));
const sharedDir = fileURLToPath(new URL('../shared', import.meta.url));
const backendUrl = process.env.BACKEND_URL ?? 'http://127.0.0.1:8000';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: { '@shared': sharedDir },
  },
  server: {
    host: '127.0.0.1',
    port: Number(process.env.FRONTEND_PORT ?? 5173),
    strictPort: true,
    // Only the app, the shared files and the installed packages. Not the whole repo, which holds the database.
    fs: { allow: [frontendDir, sharedDir, path.join(repoRoot, 'node_modules')] },
    proxy: { '/api': backendUrl },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    // More workers than physical cores makes each test much slower, and the development computer has two.
    maxWorkers: 2,
    // Every unit test should run in under this. Slower ones are marked in the output rather than failed, so a busy
    // machine doesn't fail the run.
    slowTestThreshold: 1000,
    coverage: {
      include: ['src/**/*.{ts,tsx}'],
      // The tests themselves, their helpers and the generated API types.
      exclude: ['src/**/*.test.{ts,tsx}', 'src/test/**', 'src/**/*.d.ts'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
