// Stop hook: runs `npm run check:quick` when the agent finishes a turn that leaves code changes, and sends a failure
// back to be fixed.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');

// Set when the agent is already continuing because of this hook. Letting it stop now means it blocks only once.
if (input.stop_hook_active) process.exit(0);

const cwd = process.env.CLAUDE_PROJECT_DIR ?? process.cwd();

// Documents don't need the check. HTML under frontend/ is part of the app, so it does.
const isDocument = (path) => /\.(md|txt)$/i.test(path) || (/\.html$/i.test(path) && !path.startsWith('frontend/'));

// Uncommitted and untracked files, one "XY path" entry each. `--no-renames` lists both sides of a rename.
const status = spawnSync('git', ['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames'], {
  cwd,
  encoding: 'utf8',
});
// If git fails, run the check anyway.
const changed = status.status === 0 ? status.stdout.split('\0').filter(Boolean) : null;
if (changed?.every((entry) => isDocument(entry.slice(3)))) process.exit(0);

const result = spawnSync('npm run check:quick', {
  cwd,
  shell: true,
  encoding: 'utf8',
  maxBuffer: 50 * 1024 * 1024,
  // Below the hook's own timeout in settings.json, so a hang is reported instead of the hook being dropped.
  timeout: 540_000,
});

if (result.status !== 0) {
  const output = `${result.stdout ?? ''}${result.stderr ?? ''}${result.error?.message ?? ''}`;
  const reason = `npm run check:quick failed. Fix what it reports. The end of its output:\n\n${output.slice(-6000)}`;
  console.log(JSON.stringify({ decision: 'block', reason }));
}
