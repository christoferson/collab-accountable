// Generates the frontend's API types from the backend's OpenAPI description.
// `--check` regenerates into a temporary file and fails if the checked-in file differs.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const target = path.join(root, 'frontend', 'src', 'api', 'schema.d.ts');
const check = process.argv.includes('--check');

const openapi = spawnSync('uv', ['run', 'python', '-m', 'backend.app.openapi'], {
  cwd: root,
  encoding: 'utf8',
  env: { ...process.env, PYTHONUTF8: '1' },
});
if (openapi.error || openapi.status !== 0) {
  console.error(openapi.stderr || String(openapi.error));
  console.error('Could not read the backend API description.');
  process.exit(1);
}

const temp = mkdtempSync(path.join(os.tmpdir(), 'accountable-types-'));
try {
  const input = path.join(temp, 'openapi.json');
  const output = check ? path.join(temp, 'schema.d.ts') : target;
  writeFileSync(input, openapi.stdout);

  const cli = path.join(root, 'node_modules', 'openapi-typescript', 'bin', 'cli.js');
  const generated = spawnSync(process.execPath, [cli, input, '-o', output], { cwd: root, encoding: 'utf8' });
  if (generated.status !== 0) {
    console.error(generated.stderr || generated.stdout);
    console.error('openapi-typescript failed.');
    process.exit(1);
  }

  if (check) {
    const normalize = (text) => text.replace(/\r\n/g, '\n');
    let current = '';
    try {
      current = readFileSync(target, 'utf8');
    } catch {
      // missing file counts as out of date
    }
    if (normalize(current) !== normalize(readFileSync(output, 'utf8'))) {
      console.error('The API types in frontend/src/api/schema.d.ts are out of date. Run: npm run api:types');
      process.exit(1);
    }
    console.log('API types are up to date.');
  } else {
    console.log('Wrote frontend/src/api/schema.d.ts');
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
