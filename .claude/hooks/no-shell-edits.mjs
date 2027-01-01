// PreToolUse hook: stops the shell editing files in place with sed or perl. AGENTS.md says to use the editing tool.
// Exit code 2 blocks the tool call and shows the message to the agent.
import { readFileSync } from 'node:fs';

const { tool_input: input = {} } = JSON.parse(readFileSync(0, 'utf8') || '{}');

// sed or perl where a command starts, followed in the same command by -i, a group such as -pi, or --in-place.
const IN_PLACE = /(?:^|[;&|\n(]|\bxargs)\s*(?:sed|perl)\b[^;&|\n]*?\s(?:-[a-hj-zA-Z]*i|--in-place)/;

if (IN_PLACE.test(input.command ?? '')) {
  console.error('Blocked: edit files with the editing tool, not with sed or perl (AGENTS.md).');
  process.exit(2);
}
