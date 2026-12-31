# Accountable

A sales CRM for a team: a dashboard, organizations, contacts, deals, a drag-and-drop pipeline, a revenue forecast and a list of deals going cold, behind a sign-in. `npm run dev` runs it on your own computer with its own database and made-up teammates, and needs no internet connection once it is installed, except for the Copilot. `npm start` and Render run it against Supabase. `docs/STATUS.md` says what is done.

## What you need

- [Node.js](https://nodejs.org) 22.12 or later (24 or later is what the stack asks for)
- [uv](https://docs.astral.sh/uv/) for the Python side (it installs Python 3.12 itself if needed)
- Google Chrome, for the end-to-end tests and for using the app

## Run it

```
npm run dev
```

The first time, this installs the packages it needs (`npm install` and `uv sync`), so it takes a little longer. Wait for:

```
Accountable is running at http://127.0.0.1:5173
```

Open that address in Chrome and sign in as `dana@example.com` or `sam@example.com`, with any password. These are made-up teammates for development. Press Ctrl+C in the terminal to stop it.

| Address | What it is |
|---|---|
| `http://127.0.0.1:5173` | The app |
| `http://127.0.0.1:8000/api/health` | The backend's health check |
| `http://127.0.0.1:8000/docs` | The backend's API documentation |

If a port is already in use, the command stops and names it. Choose other ports with `FRONTEND_PORT` and `BACKEND_PORT`, for example `FRONTEND_PORT=5200 npm run dev` (on Windows PowerShell: `$env:FRONTEND_PORT=5200; npm run dev`).

Your data is kept in `data/accountable.db`. That file is not committed to git.

## The Copilot

The "Copilot" button answers questions about the records and makes changes you confirm. It needs an internet connection and a key from [OpenRouter](https://openrouter.ai/keys). Add `OPENROUTER_API_KEY=your-key` to a `.env` file in this folder and start the app again. It only uses free models (`docs/specs/copilot.md`).

## Run it against Supabase

Put `DATABASE_URL`, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` in a `.env` file in this folder (it is not committed), then:

```
npm run build
npm start
```

Open `http://127.0.0.1:8000` and sign in as a person added in Supabase's dashboard. This reads and changes the Supabase database. `render.yaml` runs the same app on Render (`docs/specs/deployment.md`).

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the backend and the frontend together |
| `npm run build`, `npm start` | Builds the app and runs it against Supabase |
| `npm run check` | The formatting, lint, type and secret checks (needs [gitleaks](https://github.com/gitleaks/gitleaks)), then `npm test` |
| `npm run seed` | Replaces all data with the sample data (8 organizations, 20 contacts, 31 deals). A brand-new database is filled with it automatically. |
| `npm test` | Runs everything: the API types check, the backend tests (pytest), the frontend tests (Vitest) and the end-to-end tests (Playwright in Chrome). It fails if any test fails. |
| `npm run test:backend` | Backend tests only |
| `npm run test:frontend` | Frontend type check and tests only |
| `npm run test:e2e` | End-to-end tests only. They start their own servers on port 8100 with their own database, so your data is never touched. |
| `npm run api:types` | Regenerates the frontend's API types from the backend. Run it after changing an API route or response. `npm test` fails if the types are out of date. |
| `npm run db:revision -- "message"` | Writes a new database migration from the table definitions |

## Where things are

| Folder | What is in it |
|---|---|
| `backend/` | FastAPI app, database access and migrations, and the pytest tests |
| `frontend/` | The React app (Vite, TypeScript, Tailwind) and its Vitest tests |
| `shared/` | Files both sides read, such as the pipeline stages |
| `e2e/` | Playwright end-to-end tests |
| `scripts/` | The scripts behind `npm run dev` and `npm run api:types` |
| `docs/` | `spec.md` and `specs/` (the product as it stands), `changes/<branch name>/` (each change's `intent.md` and `plan.md`), `plan-traceability.md`, `testing-guide.md` (how to check each phase), `TECH_STACK.md`, `STATUS.md` (what is done) and `mockups/` |

## How Accountable is built: the steps and their files

This project is a way to learn the software development life cycle (SDLC) with an AI coding agent. Each step produces a file, a person checks it, and the next step reads it. The agent never jumps straight to code. Nothing moves on until the product owner (you) has approved the step before it.

| Step | What happens | Who does what | File it produces |
|---|---|---|---|
| 0. Ground rules | Tell the agent where things are, what the stack is and how to work. | You write them once. The agent reads them at the start of every session. | `AGENTS.md` (where to find things), `docs/TECH_STACK.md` (the stack), `.claude/skills/brand/` (fonts, colors and tone) |
| 1. Intent | Say what we are building and why, in plain words, with the success criteria (SC 1 to 8). | You write a first draft. | `docs/changes/mvp/intent.md` |
| 2. Hearing session | The agent reads the intent and interviews you about anything unclear or missing: scope, users, constraints and what success looks like. | The agent asks, you answer, the agent writes your answers into the intent. You review it. | `docs/changes/mvp/intent.md` (updated) |
| 3. Spec | The agent turns the intent into numbered requirements (G1, D3, P2 ...) and a design: data model, layers, API, screens, brand. Concerns that need your decision are listed at the top. | The agent writes. You approve, and answer the concerns. | `docs/spec.md` |
| 4. Mockups | Three different HTML designs of the dashboard and pipeline, each with a screenshot, so you can choose a look before anything is built. | The agent builds. You pick one and ask for tweaks. | `docs/mockups/` (you chose `mockup-1-calm.html`) |
| 5. Plan | The work is put in order in nine phases: files that change, order of work, risks and proof (tests). No code yet. | The agent writes. You approve, and decide the risks. | `docs/changes/mvp/plan.md` |
| 6. Traceability | A check that every requirement ID in the spec is delivered in a phase and has a test. | The agent builds the table, and fixes any gaps in the plan. | `docs/plan-traceability.md` |
| 7. Design review | The package structure and layers are questioned before code exists, so the design stays cohesive without being over-built. | You ask, the agent reviews and proposes, you decide. | `docs/spec.md` and `docs/changes/mvp/plan.md` (updated) |
| 8. Build, one phase at a time | The agent builds one phase of the plan with its tests, then stops. | The agent codes and runs the tests. You check the result with the guide, then say whether the phase is finished. | The code in `backend/`, `frontend/`, `shared/`, `e2e/` and `scripts/` |
| 9. Test | Each phase has automated tests and a short manual check. | The agent runs `npm test`. You run the manual steps in Chrome. | `docs/testing-guide.md`, and the tests next to the code |
| 10. Status | After you confirm a phase is finished, the agent records what is done, how to run it and what is next. | The agent writes, only after you say it's done. | `docs/STATUS.md` |
| 11. Commit | You read what changed, and commit it. | The agent stages the files and stops. You commit. | The git history |

The order matters, and so does what each file is for:

- **`docs/changes/mvp/intent.md`** says *what* and *why*. It was what the MVP's spec and plan were checked against.
- **`docs/spec.md`** says *exactly what the software must do* (requirements with IDs) and *how it will be shaped* (design). Anyone can read a requirement and ask "is this built, and is it tested?".
- **`docs/changes/mvp/plan.md`** says *in what order* the spec gets built, what could go wrong, and what proves each phase works.
- **`docs/plan-traceability.md`** shows nothing in the spec was forgotten: one row per requirement, with its phase and tests.
- **`docs/STATUS.md`** says where the project is now and how to run it. It is updated only when you confirm a phase is done.
- **`docs/testing-guide.md`** says how you check each phase yourself.

Each file has its own check by a person before the next one starts. A mistake caught in the intent costs a sentence to fix. The same mistake caught in the code costs a phase of rework.

### The prompts used so far

The prompts at the end of this file are the ones that drove steps 2, 3, 5 and 6. Between them, you also gave the agent standing instructions: ask before marking work finished, build one phase at a time and stop at the end of each, and never commit for you.


---




claude mcp add -s project playwright -- npx @playwright/mcp@latest



---
git switch main
git pull origin main

---

git switch -c week1-day2-end main

git push -u origin week1-day2-end


----

Read docs/intent.md and interview me about anything unclear or missing: scope, users, constraints and what success looks like. Then update intent.md with my answers.

Read docs/intent.md and write docs/spec.md with the requirements and the design for the MVP. Use the brand skill. List any concerns at the top.

Read docs/intent.md and docs/spec.md and write docs/plan.md with four sections: Files that change, Order of work, Risks and Proof. Order the work in phases. Proof lists the unit and end-to-end tests. Don't write any code yet.

The docs/plan.md document identfies spec ids delivered against each part of the plan. how can you be sure you have covered everything. please reply with a table listing all spec ids and referencing which phase of the plan they are delivered in, for traceability. save it as plan-traceability.md 