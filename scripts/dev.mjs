// Fetches what is missing, then runs the backend and the page together.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

function run(command) {
  const result = spawnSync(command, { cwd: root, stdio: "inherit", shell: true });
  if (result.status !== 0) {
    console.error(`Setup failed: ${command}`);
    process.exit(result.status ?? 1);
  }
}

if (!existsSync(join(root, "node_modules", "vite"))) run("npm install");
run("uv sync");

const apiPort = process.env.STATUS_API_PORT ?? "8790";
const pagePort = process.env.STATUS_PAGE_PORT ?? "5190";

// The backend stops when its input pipe closes, which happens however this script ends.
// Stopping `uv` alone would leave the server it started running on Windows.
const backend = spawn("uv", ["run", "--directory", "backend", "uvicorn", "status_app.main:app", "--port", apiPort], {
  cwd: root,
  stdio: ["pipe", "inherit", "inherit"],
  env: { ...process.env, STATUS_STOP_ON_STDIN_CLOSE: "1" },
});
const page = spawn(process.execPath, [join(root, "node_modules", "vite", "bin", "vite.js")], {
  cwd: join(root, "frontend"),
  stdio: "inherit",
});
const children = [backend, page];

let stopping = false;
function stop(code) {
  if (stopping) return;
  stopping = true;
  backend.stdin.end();
  page.kill();
  process.exitCode = code;
}

for (const child of children) {
  child.on("error", (error) => {
    console.error(error.message);
    stop(1);
  });
  child.on("exit", (code) => stop(code ?? 1));
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

async function answers(url) {
  try {
    return (await fetch(url)).ok;
  } catch {
    return false;
  }
}

// The first run also writes the sample history, so allow a while.
for (let attempt = 0; attempt < 120 && !stopping; attempt++) {
  if ((await answers(`http://localhost:${pagePort}`)) && (await answers(`http://127.0.0.1:${apiPort}/api/health`))) {
    console.log(`Accountable Status is running at http://localhost:${pagePort}`);
    break;
  }
  await new Promise((resolve) => setTimeout(resolve, 500));
}
