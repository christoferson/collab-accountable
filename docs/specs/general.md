# General

## Requirements

| ID | Requirement |
|---|---|
| G1 | `npm run dev` starts the backend and frontend together on Mac, Linux and Windows. Opening the address it prints (`http://127.0.0.1:5173`) shows the sign-in screen, and signing in as one of the made-up teammates lands on the dashboard. It uses a local SQLite database, filled with sample data when new, and never touches Supabase. |
| G2 | The deployed app and `npm start` need an internet connection, for Supabase. `npm run dev` and the tests run without one, except that the Copilot in `npm run dev` needs it to reach OpenRouter. Fonts, icons and chart code are all bundled. |
| G3 | Every create, edit, delete, move and mark-done change is saved to the database at once and survives a refresh and a restart. |
| G4 | `npm run seed` replaces all data in the local database with the sample data. It works on another database only if `DATABASE_URL` is set in the environment, and on Postgres it first names the database, without its password, and goes on only if you type `yes`. |
| G5 | `npm test` runs the API types check and the backend, frontend and end-to-end tests, and fails if any fails. Tests use their own database and never touch Supabase or OpenRouter, with or without the settings in `.env`. CI needs no secrets. |
| G7 | `npm run check` fails if any of these fails: Prettier and ESLint (recommended TypeScript, React Hooks and accessibility rules), ruff format and ruff check, a cyclomatic complexity over 15 in any function, tsc, ty, gitleaks, `npm test`, or unit test coverage under 80%. `npm run check:quick` runs the same without the end-to-end tests, and `npm run format` fixes the formatting. |
| G8 | A git pre-commit hook (lefthook) formats the staged files, then runs lint, types and a gitleaks scan of the staged changes, without tests. For the coding agent, a hook runs `npm run check:quick` when a turn ends and sends a failure back once. It skips the check when nothing but Markdown, text or HTML files has changed since the last commit, though HTML under `frontend/` still counts as code. Another hook blocks edits to `.env`, and one stops the shell editing files in place with `sed` or `perl`. The `.env` block on shell commands catches the usual ways of writing to it, not every way. |
| G6 | Data is reachable only by someone signed in (U5). `npm run dev` listens on `127.0.0.1` only. |

The supported browser is the latest Chrome on a laptop or desktop. Other browsers are not checked.

`npm run dev` needs Node.js 22.12 or later and uv. It installs the npm and Python packages on first start if they're missing, stops with a plain message if uv is missing, or a port is in use, and takes `FRONTEND_PORT` and `BACKEND_PORT` (5173 and 8000). It needs no settings. For the Copilot it takes `OPENROUTER_API_KEY`, and optionally `OPENROUTER_MODEL`, from the environment or `.env`, and no other setting from that file.

`npm start` reads `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` from `.env`, which stays out of git, and stops with a plain message if one is missing. It also reads the two Copilot settings, and starts without them. A setting already in the environment wins. Nothing else reads `.env`.
