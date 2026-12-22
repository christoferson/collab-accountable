# Accountable

A sales CRM that runs on your own computer: a dashboard, organizations, contacts, deals and a drag-and-drop pipeline. It needs no internet connection once it is installed.

The build is in phases. Phase 0 (the skeleton) is in place: the app starts, shows the brand page and talks to its backend. The real screens arrive in the later phases. `docs/STATUS.md` says what is done.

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

Open that address in Chrome. Press Ctrl+C in the terminal to stop it.

| Address | What it is |
|---|---|
| `http://127.0.0.1:5173` | The app |
| `http://127.0.0.1:8000/api/health` | The backend's health check |
| `http://127.0.0.1:8000/docs` | The backend's API documentation |

If a port is already in use, the command stops and names it. Choose other ports with `FRONTEND_PORT` and `BACKEND_PORT`, for example `FRONTEND_PORT=5200 npm run dev` (on Windows PowerShell: `$env:FRONTEND_PORT=5200; npm run dev`).

Your data is kept in `data/accountable.db`. That file is not committed to git.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the backend and the frontend together |
| `npm run seed` | Replaces all data with the sample data (8 organizations, 20 contacts, 31 deals). A brand-new database is filled with it automatically. |
| `npm test` | Runs everything: the API types check, the backend tests (pytest), the frontend tests (Vitest) and the end-to-end tests (Playwright in Chrome). It fails if any test fails. |
| `npm run test:backend` | Backend tests only |
| `npm run test:frontend` | Frontend type check and tests only |
| `npm run test:e2e` | End-to-end tests only. They start their own servers on ports 5273 and 8100 with their own database, so your data is never touched. |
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
| `docs/` | `intent.md` (what we're building), `spec.md` (requirements and design), `plan.md` (the build order), `plan-traceability.md`, `testing-guide.md` (how to check each phase), `TECH_STACK.md`, `STATUS.md` (what is done) and `mockups/` |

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