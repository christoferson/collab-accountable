// Starts the backend and the frontend together. Works the same on Windows, Mac and Linux.
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWindows = process.platform === 'win32';
const backendPort = Number(process.env.BACKEND_PORT ?? 8000);
const frontendPort = Number(process.env.FRONTEND_PORT ?? 5173);
const address = `http://127.0.0.1:${frontendPort}`;

function fail(message) {
  console.error(`\n${message}\n`);
  process.exit(1);
}

function run(command, args, label) {
  const result = spawnSync(command, args, { cwd: root, stdio: 'inherit', shell: isWindows && command === 'npm' });
  if (result.error || result.status !== 0) fail(`${label} failed. See the messages above.`);
}

function installMissingPackages() {
  const uv = spawnSync('uv', ['--version'], { stdio: 'ignore' });
  if (uv.error || uv.status !== 0) {
    fail('uv is not installed. Install it first (https://docs.astral.sh/uv/), then run this command again.');
  }
  if (!existsSync(path.join(root, 'node_modules'))) {
    console.log('First start: installing the frontend packages (npm install).');
    run('npm', ['install'], 'npm install');
  }
  if (!existsSync(path.join(root, '.venv'))) {
    console.log('First start: installing the backend packages (uv sync).');
    run('uv', ['sync'], 'uv sync');
  }
}

function portIsFree(port) {
  return new Promise((resolve) => {
    const probe = net.createServer();
    probe.once('error', () => resolve(false));
    probe.once('listening', () => probe.close(() => resolve(true)));
    probe.listen(port, '127.0.0.1');
  });
}

const children = [];

function start(label, command, args, env) {
  const child = spawn(command, args, {
    cwd: root,
    env: { ...process.env, ...env },
    shell: isWindows && command === 'npm',
    detached: !isWindows,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const prefix = (stream, target) => {
    let pending = '';
    stream.on('data', (chunk) => {
      pending += chunk.toString();
      const lines = pending.split(/\r?\n/);
      pending = lines.pop() ?? '';
      for (const line of lines) target.write(`[${label}] ${line}\n`);
    });
  };
  prefix(child.stdout, process.stdout);
  prefix(child.stderr, process.stderr);
  child.on('exit', (code) => {
    // Wait a moment: when the whole group is being stopped (Ctrl+C or a test run ending),
    // the children exit before this script has noticed it is shutting down.
    setTimeout(() => {
      if (!shuttingDown) {
        console.error(`\n[${label}] stopped unexpectedly (exit code ${code}).`);
        shutdown(1);
      }
    }, 500);
  });
  children.push(child);
}

let shuttingDown = false;

function stopTree(child) {
  if (child.exitCode !== null || child.pid === undefined) return;
  if (isWindows) {
    spawnSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
  } else {
    try {
      process.kill(-child.pid, 'SIGTERM');
    } catch {
      child.kill('SIGTERM');
    }
  }
}

function shutdown(code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  children.forEach(stopTree);
  setTimeout(() => process.exit(code), 300);
}

async function isUp(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

// Ask the backend first, so the frontend's proxy isn't asked before there is something to proxy to.
async function waitUntilReady() {
  const deadline = Date.now() + 90_000;
  while (Date.now() < deadline && !shuttingDown) {
    if ((await isUp(`http://127.0.0.1:${backendPort}/api/health`)) && (await isUp(`${address}/api/health`))) {
      return true;
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  return false;
}

installMissingPackages();

for (const [name, port, variable] of [
  ['backend', backendPort, 'BACKEND_PORT'],
  ['frontend', frontendPort, 'FRONTEND_PORT'],
]) {
  if (!(await portIsFree(port))) {
    fail(
      `Port ${port} is already in use, so the ${name} can't start. Stop the other program, or set ${variable} to a different port.`,
    );
  }
}

process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

// The Copilot's two settings may come from the .env file. Nothing else in the file is taken, so development
// can't reach Supabase. A setting already in the environment wins, even an empty one.
function copilotSettings() {
  const file = path.join(root, '.env');
  if (!existsSync(file)) return {};
  const inFile = parseEnv(readFileSync(file, 'utf8'));
  const wanted = ['OPENROUTER_API_KEY', 'OPENROUTER_MODEL'];
  return Object.fromEntries(
    wanted.filter((name) => !(name in process.env) && name in inFile).map((name) => [name, inFile[name]]),
  );
}

// Development never touches Supabase: it has its own database and made-up teammates, whatever the environment says.
start('backend', 'uv', ['run', 'python', '-m', 'backend.app'], {
  ...copilotSettings(),
  ACCOUNTABLE_PORT: String(backendPort),
  ACCOUNTABLE_HOST: '127.0.0.1',
  ACCOUNTABLE_TEST_SIGN_IN: '1',
  DATABASE_URL: `sqlite:///${path.join(root, 'data', 'accountable.db').replaceAll('\\', '/')}`,
});
start('frontend', 'npm', ['run', 'dev', '--workspace', 'frontend'], {
  FRONTEND_PORT: String(frontendPort),
  BACKEND_URL: `http://127.0.0.1:${backendPort}`,
});

if (await waitUntilReady()) {
  console.log(`\nAccountable is running at ${address}`);
  console.log('Sign in as dana@example.com or sam@example.com, with any password.\nPress Ctrl+C to stop.\n');
} else if (!shuttingDown) {
  console.error('\nAccountable did not start within 90 seconds. See the messages above.');
  shutdown(1);
}
