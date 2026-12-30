// `npm start`: runs the built app against Supabase, with the settings from the environment or the .env file.
// Render starts the app with this too. Run `npm run build` first.
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const settingsFile = path.join(root, '.env');
const REQUIRED = ['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY'];

// A setting already in the environment wins over the file. A host such as Render has no file at all.
if (existsSync(settingsFile)) process.loadEnvFile(settingsFile);

const missing = REQUIRED.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error(`\nMissing: ${missing.join(', ')}. Add ${missing.length > 1 ? 'them' : 'it'} to the .env file.\n`);
  process.exit(1);
}

if (!existsSync(path.join(root, 'frontend', 'dist', 'index.html'))) {
  console.error('\nThe app has not been built. Run npm run build first.\n');
  process.exit(1);
}

// People sign in through Supabase here, never as a made-up teammate.
const env = { ...process.env, ACCOUNTABLE_SERVE_APP: '1' };
delete env.ACCOUNTABLE_TEST_SIGN_IN;

const app = spawn('uv', ['run', 'python', '-m', 'backend.app'], { cwd: root, env, stdio: 'inherit' });
app.on('error', () => {
  console.error('\nuv is not installed. Install it first (https://docs.astral.sh/uv/), then run this command again.\n');
  process.exit(1);
});
app.on('exit', (code) => process.exit(code ?? 1));
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => app.kill(signal));
