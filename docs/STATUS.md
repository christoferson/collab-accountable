All phases (0 to 8) of `docs/changes/mvp/plan.md` are done. The app starts and shows the brand page, with "Backend connected" from the backend's health check. The backend can create, edit and delete organizations, contacts and deals, move deals between stages, log activities and follow-ups, and work out the dashboard figures. A new database is filled with sample data. The app has its shell, the shared pieces, and the organization, contact and deal screens (lists, forms, delete confirmations and detail pages). Contact and deal pages have timelines where you can log, edit, delete and mark done activities. The Pipeline board lets you drag deals between and within columns with the mouse or keyboard. The Dashboard shows four figures, a revenue line chart, a deals bar chart, the pipeline funnel, follow-ups that can be marked done, and recent activity. `docs/testing-guide.md` says how to check each phase.

## How to run

You need Node.js 22.12 or later, uv and Google Chrome.

- `npm run dev` starts the backend and frontend. The first run installs the packages. Open http://127.0.0.1:5173 when it says "Accountable is running". Ctrl+C stops it.
- The backend is on http://127.0.0.1:8000 (`/api/health` and `/docs`).
- `FRONTEND_PORT` and `BACKEND_PORT` change the ports.
- `npm test` runs the API types check, the backend tests, the frontend tests and the end-to-end tests in Chrome. The end-to-end tests use ports 5273 and 8100 and their own database.
- `npm run check` needs gitleaks 8 on the PATH.
- `npm run api:types` regenerates the frontend API types. `npm run db:revision -- "message"` writes a migration.
- `npm run seed` replaces all data with the sample data (8 organizations, 20 contacts, 31 deals). A brand-new database is filled with it automatically.
- http://127.0.0.1:8000/docs is an interactive page for trying the API.

## Done

- `.gitignore` covers both Python and Node.
- `docs/changes/mvp/intent.md` is written, updated after an interview and reviewed and approved by the product owner.
- `docs/spec.md` has the requirements and design for the MVP, and is reviewed and approved by the product owner.
- `docs/mockups/` has three mockups of the dashboard and pipeline. The product owner chose mockup 1 (`mockup-1-calm.html`) as the design to build from.
- `docs/changes/mvp/plan.md` has the files that change, the order of work in nine phases, the risks and the proof (tests), and is reviewed and approved by the product owner. `docs/plan-traceability.md` maps every spec ID to its phase and tests.
- Fonts and colors are defined by the brand skill (Instrument Sans, Instrument Serif, JetBrains Mono).
- Phase 0: the backend (FastAPI, SQLite, Alembic with an empty first state), the frontend (React, Vite, Tailwind with the brand tokens), the shared stage list, `npm run dev`, and all four test layers passing in `npm test`.
- Phase 1: the database tables, constraints and first migration; the entities and their rules; repositories and services for organizations, contacts and deals with validation, delete counts and the delete rules; the 422, 404 and 409 error responses; the sample data and `npm run seed`. A new deal starts at its stage's usual probability. Editing a deal can't change its stage yet (Phase 2).
- Phase 2: moving deals and changing stage (order, probability, close date, timeline entry, all in one transaction), activities with timelines and follow-ups, the dashboard endpoint, the shared expected-revenue cases, and sample activities (47, including one stage-change entry for each deal past New). Editing a deal's stage uses the same rules as a move.
- Phase 3: the app shell and sidebar from mockup 1, the eight routes, the typed API client, refetch of every query after any change, formatters, the late check and board totals (checked against the same expected-revenue cases as the backend), `DataTable` with search and sorting, `RecordDialog`, `DeleteConfirm`, chips, `Money`, and the loading, empty and error states.
- Phase 4: the Organizations, Contacts and Deals lists with search, sorting, add, edit and delete with confirmation (counts of what else goes), the contact status filter, the deal form (contact choice limited to the organization, probability following the stage, stage editable), Late labels, and the three detail pages with linked records. Timelines on the detail pages come in Phase 5.
- Phase 5: the Timeline panel on contact and deal pages (newest first, type icons, follow-up status), the Log activity and edit dialog, mark done, delete with confirmation, automatic stage-change entries with no edit or delete, and a contact's timeline including the entries of the deals they are main contact on.
- Phase 6: the Pipeline board with six columns, cards, column and board totals (value and expected revenue), drag and drop with the mouse and the keyboard (between columns and within one), the optimistic update with roll-back and an error message, add a deal in a column, and Late labels on cards.
- Phase 7: the Dashboard with summary tiles, revenue and deals-won charts for the last 6 months (with exact figures on hover and a hidden table for screen readers), the funnel, follow-ups grouped as overdue and next 14 days with mark done, and the 10 latest activities.
- Phase 8: the temporary `/shared-pieces` page was removed; a screens test opens every screen at 1280 and 1440 px, checks nothing overflows and nothing is fetched from the internet, and saves screenshots to `docs/screenshots/`; a not-found page and an error-with-retry check were added; the delete from a detail page no longer re-requests the deleted record.
- After Phase 8, at the product owner's request: the Dashboard and Pipeline were brought closer to mockup 1 (tile icons, funnel, follow-up pills, Pipeline summary strip); the three list pages have colour (icon badges, summary tiles, initials circles); detail pages have a breadcrumb back to the list. These are B1 to B4 in `docs/spec.md`.
- End-to-end tests run on a fixed date (15 June 2026) and compare each screen with a reference image in `e2e/baseline/` (X1). `npm run test:e2e:update` replaces them.
- Review fixes: a copy of the database is made (`<name>.bak`) before a pending migration, and a failed migration stops with a plain message; the follow-up date rule allows one day of slack for the UTC date; the drag loop on the Pipeline and a refetch of a just-deleted record were fixed.
- `docs/testing-guide.md` says how to test each phase.
- `README.md` has a run guide at the top, above the course notes.
- The docs are organized for future changes: `docs/spec.md` describes the whole product as it stands, each change has its `intent.md` and `plan.md` in `docs/changes/<branch name>/` (the MVP's are in `docs/changes/mvp/`), and `docs/REVIEW.md` flags code the spec doesn't describe.
- `docs/STANDARDS.md` has the code standards. `AGENTS.md` points to it, and `docs/REVIEW.md` checks changes against it.
- `npm run check` runs Prettier, ESLint, ruff, tsc, ty, gitleaks and `npm test` with at least 80% unit test coverage (G7 in `docs/spec.md`). `npm run check:quick` leaves out the end-to-end tests, and `npm run format` fixes the formatting. The last full run passed: 128 backend (92% coverage), 221 frontend (93% or more on every measure) and 63 end-to-end tests.
- Hooks (G8 in `docs/spec.md`): a lefthook pre-commit hook formats the staged files and runs lint, types and gitleaks; for the coding agent, one hook runs `npm run check:quick` when a turn ends (skipped when only Markdown, text or HTML documents changed) and another blocks edits to `.env`. `npm install` sets up the git hook.
- Test fixes: the frontend tests now pass when started from a lowercase drive letter on Windows, and one slow first-render test waits longer.
- Dark mode (`docs/changes/dark-mode/`, L2 and L4 to L7 in `docs/spec.md`): a "Dark mode" switch at the bottom of the sidebar, remembered in the browser and applied before the first paint; every color is a token with a value for each mode, and a test checks the dark text contrast. Screenshots of the dashboard and pipeline in both modes are in the change folder. The last full `npm run check` passed: 128 backend, 267 frontend and 68 end-to-end tests. The product owner has checked the screens in the browser and is happy with them.

## Decisions made while planning

The one raw SQL line for the foreign-key setting is approved, the four spec decisions marked "Decide" (bundled fonts, stage colors, setup on first run, close date on Won or Lost) are approved as written, the `.gitignore` was rewritten to follow best practice, and the sample data now has 12 Won deals (31 deals in all) so the charts have data in every month. Mockup 1 still shows the earlier, smaller data set.

## Known limits

- ESLint is on version 9, which is no longer supported, until `eslint-plugin-jsx-a11y` supports version 10.
- Node here is 22.14, and the stack asks for 24 or later. The frontend tests use jsdom 27 for that reason.
- Only Windows has been tested.
- White text on Cerulean (3.96:1) and Raspberry (3.62:1), and Cerulean and Raspberry small text on white, are under 4.5:1. The product owner decided to keep the brand colors as they are.
- Some end-to-end tests failed now and then in earlier full runs. Two causes were found and fixed (a drag loop on the Pipeline and a request for a just-deleted record). The last full `npm test` after the review fixes passed: 128 backend, 153 frontend and 63 end-to-end tests.
- The reference images are light mode only, so a later change to dark mode's look would not fail a test.
- `npm run test:e2e:update` only rewrites images that differ by more than the test's tolerance, so a very small change can leave an old image in place.
- The reference images in `e2e/baseline/` were taken on Windows with Chrome. Other systems will probably need their own.
- The backend has no login. It listens on 127.0.0.1 only and refuses other Host names, so it is meant for one person on their own computer.

## Ideas for later

Not planned or approved. Each would need a spec entry and a plan first.

- Quick-add for activities: a "Log activity" button on the Dashboard that lets you pick the contact or deal.
- A Lost reason: one short field when a deal is lost, so the Dashboard can show why deals are lost.
- Filters on the Deals list by stage and by late, as Contacts has by status; filter the Pipeline board by organization.
- A "system" colour mode that follows the device's setting.
- Dashboard: pick the period (this quarter, last 12 months) instead of the fixed 6 months.
- Dashboard: win rate and average deal size next to Won this month.
- Dashboard: click-through from the funnel rows, the Late count and the overdue tile to the matching filtered list.
- Pipeline: show a deal's age in its stage on the card, so stuck deals are visible.
- Pipeline: a forecast by close month, using expected revenue, as a second view.
- Tests: speed up the end-to-end suite with a faster database reset or a shared seed snapshot.

Next: nothing planned. The MVP is complete and waiting for the product owner's sign-off.
