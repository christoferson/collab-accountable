// PreToolUse hook for the reviewer subagent: lets its shell run only commands that read.
// Exit code 2 blocks the tool call and shows the message to the agent. Anything not clearly safe is blocked.
import { readFileSync } from 'node:fs';

const COMMANDS = new Set(['cat', 'cd', 'grep', 'head', 'ls', 'tail', 'wc']);
const GIT = new Set([
  'blame',
  'cat-file',
  'diff',
  'grep',
  'log',
  'ls-files',
  'ls-tree',
  'merge-base',
  'rev-list',
  'rev-parse',
  'shortlog',
  'show',
  'status',
]);

// The only shell syntax let through: quoted text, separators between commands, spaces and plain words.
// Anything else, such as a redirect, a variable or a substitution, matches nothing.
const TOKEN =
  /'(?<single>[^']*)'|"(?<double>(?:[^"$`\\]|\\[^"$`\\]|\$(?![({\w]))*)"|(?<separator>[;|&\n]+)|(?<space>[^\S\n]+)|(?<plain>(?:@\{\w+\}|[^'"\s;|&<>$`(){\\])+)/gy;

// Splits a command line into commands and their words. Returns null if any of it isn't understood.
function parse(line) {
  const commands = [[]];
  let word = null;
  const endWord = () => {
    if (word !== null) commands.at(-1).push(word);
    word = null;
  };
  let end = 0;
  for (const { 0: token, groups } of line.matchAll(TOKEN)) {
    end += token.length;
    if (groups.separator !== undefined || groups.space !== undefined) endWord();
    else word = (word ?? '') + (groups.single ?? groups.double ?? groups.plain);
    if (groups.separator !== undefined) commands.push([]);
  }
  endWord();
  return end === line.length ? commands.filter((words) => words.length > 0) : null;
}

function reads([name, ...args]) {
  if (name !== 'git') return COMMANDS.has(name);
  const [subcommand, ...options] = args[0] === '--no-pager' ? args.slice(1) : args;
  if (!GIT.has(subcommand)) return false;
  // These write a file or start another program. Git also accepts them shortened.
  if (options.some((option) => /^--(ou|ext|op)/.test(option))) return false;
  return !(subcommand === 'grep' && options.some((option) => /^-[^-]*O/.test(option)));
}

const { tool_input: input = {} } = JSON.parse(readFileSync(0, 'utf8') || '{}');
// Throwing away error messages writes nothing.
const commands = parse((input.command ?? '').replace(/2>(&1|\s*\/dev\/null)/g, ' '));

if (!commands?.every(reads)) {
  console.error(
    `Blocked: the reviewer only reads. Use git ${[...GIT].join(', ')}, or ${[...COMMANDS].join(', ')}, ` +
      'with no redirects, variables or substitutions.',
  );
  process.exit(2);
}
