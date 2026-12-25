// PreToolUse hook: blocks any edit to a .env file. Exit code 2 blocks the tool call and shows the message to the agent.
import { readFileSync } from 'node:fs';

const { tool_input: input = {} } = JSON.parse(readFileSync(0, 'utf8') || '{}');

// Windows ignores case and trailing dots or spaces in file names, so `.ENV.` is the same file.
const isEnvFile = (path) =>
  path
    .split(/[\\/]/)
    .pop()
    .replace(/[. ]+$/, '')
    .toLowerCase() === '.env';

// Shell commands can't be judged for certain. This catches the usual ways of writing, moving or removing the file.
const ENV = String.raw`(?<![\w.-])\.env(?![\w.-])`;
const SHELL_WRITES = [
  new RegExp(String.raw`>\s*["']?(?:[^\s"'|;&<>]*[\\/])?${ENV}`, 'i'),
  new RegExp(
    String.raw`\b(?:tee|sed\s[^;&|\n]*-i|rm|mv|cp|touch|truncate|dd|ln|del|Set-Content|Add-Content|Out-File|Remove-Item|Move-Item|Copy-Item|New-Item|Rename-Item)\b[^;&|\n]*${ENV}`,
    'i',
  ),
];

const path = input.file_path ?? input.notebook_path;
const blocked = path ? isEnvFile(path) : SHELL_WRITES.some((pattern) => pattern.test(input.command ?? ''));

if (blocked) {
  console.error('Blocked: .env holds secrets and must not be edited by the agent. Ask the user to change it.');
  process.exit(2);
}
