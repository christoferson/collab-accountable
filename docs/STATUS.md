Phases 0 and 1 of `docs/plan.md` are done. The app starts and shows the brand page, with "Backend connected" from the backend's health check. The backend can create, edit and delete organizations, contacts and deals, and a new database is filled with sample data. There are no CRM screens yet (they start in Phase 3). `docs/testing-guide.md` says how to check each phase.

## How to run

You need Node.js 22.12 or later, uv and Google Chrome.

- `npm run dev` starts the backend and frontend. The first run installs the packages. Open http://127.0.0.1:5173 when it says "Accountable is running". Ctrl+C stops it.
- The backend is on http://127.0.0.1:8000 (`/api/health` and `/docs`).
- `FRONTEND_PORT` and `BACKEND_PORT` change the ports.
- `npm test` runs the API types check, the backend tests, the frontend tests and the end-to-end tests in Chrome. The end-to-end tests use ports 5273 and 8100 and their own database.
- `npm run api:types` regenerates the frontend API types. `npm run db:revision -- "message"` writes a migration.
- `npm run seed` replaces all data with the sample data (8 organizations, 20 contacts, 31 deals). A brand-new database is filled with it automatically.
- http://127.0.0.1:8000/docs is an interactive page for trying the API.

## Done

- `.gitignore` covers both Python and Node.
- `docs/intent.md` is written, updated after an interview and reviewed and approved by the product owner.
- `docs/spec.md` has the requirements and design for the MVP, and is reviewed and approved by the product owner.
- `docs/mockups/` has three mockups of the dashboard and pipeline. The product owner chose mockup 1 (`mockup-1-calm.html`) as the design to build from.
- `docs/plan.md` has the files that change, the order of work in nine phases, the risks and the proof (tests), and is reviewed and approved by the product owner. `docs/plan-traceability.md` maps every spec ID to its phase and tests.
- Fonts and colors are defined by the brand skill (Instrument Sans, Instrument Serif, JetBrains Mono).
- Phase 0: the backend (FastAPI, SQLite, Alembic with an empty first state), the frontend (React, Vite, Tailwind with the brand tokens), the shared stage list, `npm run dev`, and all four test layers passing in `npm test`.
- Phase 1: the database tables, constraints and first migration; the entities and their rules; repositories and services for organizations, contacts and deals with validation, delete counts and the delete rules; the 422, 404 and 409 error responses; the sample data and `npm run seed`. A new deal starts at its stage's usual probability. Editing a deal can't change its stage yet (Phase 2).
- `docs/testing-guide.md` says how to test each phase.
- `README.md` has a run guide at the top, above the course notes.

## Decisions made while planning

The one raw SQL line for the foreign-key setting is approved, the four spec decisions marked "Decide" (bundled fonts, stage colors, setup on first run, close date on Won or Lost) are approved as written, the `.gitignore` was rewritten to follow best practice, and the sample data now has 12 Won deals (31 deals in all) so the charts have data in every month. Mockup 1 still shows the earlier, smaller data set.

## Known limits

- Node here is 22.14, and the stack asks for 24 or later. Phase 3 needs jsdom 27 for that reason.
- Only Windows has been tested.

Next: Phase 2 of `docs/plan.md`, stage changes, activities and the dashboard in the backend. Work stops at the end of each phase for the product owner to confirm.
