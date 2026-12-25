// Stop hook: runs `npm run check:quick` when the agent finishes a turn, and sends a failure back to be fixed.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const input = JSON.parse(readFileSync(0, 'utf8') || '{}');

// Set when the agent is already continuing because of this hook. Letting it stop now means it blocks only once.
if (input.stop_hook_active) process.exit(0);

const result = spawnSync('npm run check:quick', {
  cwd: process.env.CLAUDE_PROJECT_DIR ?? process.cwd(),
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
