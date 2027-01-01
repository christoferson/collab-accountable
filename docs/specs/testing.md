# Testing

Tests use their own database, so your data is never touched.

| Layer | What it covers |
|---|---|
| pytest | Validation, ordering and revenue rules, migrations, stage changes and moves, delete rules, dashboard figures, sample data, token checks, refused requests, who added and changed each record, the seed confirmation, the Copilot's tools, confirmations, limits and errors against a stand-in model, reading, mapping and saving an import and refusing bad files, company settings and the going-cold days they set |
| Vitest | Formatters, late check, board totals, forms, screens and shared components, sign-in screen, initials menu, theme choice, search, the Copilot panel, the import screen, the company settings screen and the name in the sidebar |
| API types check | The checked-in frontend types match the backend |
| Playwright (Chrome) | The main journeys through the built app, failing on any browser console error, plus the screen images (X1), signing in and out, search, and that the theme choice works and is remembered after a reload, a Copilot question and confirmed change, an import of made-up files, and saving the company settings |

Passing tests isn't enough on its own: a person also uses the app in Chrome and looks at each screen.

| ID | Requirement |
|---|---|
| X1 | End-to-end tests run on a fixed date, Monday 15 June 2026 (`ACCOUNTABLE_FIXED_NOW` for the backend, a fixed clock in the browser), and compare each screen at 1440 px with a reference image in `e2e/baseline/`. `npm run test:e2e:update` replaces the images when a change in look is on purpose. The images were taken on Windows with Chrome. |
| X2 | Every unit test runs in under a second on the development computer. |
| X3 | The test sign-in lets the person developing, the end-to-end tests and ui-check sign in as made-up teammates, with any password and without touching Supabase. `npm run dev` always uses it. The teammates are `dana@example.com` (Dana Lee) and `sam@example.com`, who has no name. It is on only when `ACCOUNTABLE_TEST_SIGN_IN=1`, and the backend refuses to start with it unless the database is SQLite and it listens on `127.0.0.1`. |
| X4 | No test calls a real model or uses the real key. Tests point the backend at a stand-in for OpenRouter with `ACCOUNTABLE_OPENROUTER_URL`, which is ignored unless the test sign-in is on. |
