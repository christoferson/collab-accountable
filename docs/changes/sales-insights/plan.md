# Plan: sales insights

## Files that change

- **Backend:** new `domain/months.py` (the month arithmetic, moved out of the dashboard service), `expected_revenue_by_group` in `domain/pipeline.py`, new `services/insights.py`, `schemas/insights.py` and `routers/insights.py`, `main.py`.
- **Frontend:** new `features/insights/` (page, chart, data hook), chart pieces shared with the dashboard moved to `components/`, `routes.tsx`, `components/Shell.tsx`, the generated API types.
- **End to end:** new `e2e/insights.spec.ts`, the screen lists in `screens`, `shell` and `theme`, and every reference image, because the sidebar gains a link.
- **Docs:** `docs/spec.md`, new `docs/specs/insights.md`, `screens.md`, `design.md`, `README.md`.

## Order of work

1. Backend: the forecast and `GET /api/insights/forecast`, with its tests.
2. Frontend: the screen, with its tests.
3. End to end, new reference images and the full check.

## Risks

- **Rounding:** parts rounded one by one may not add up to the dashboard's total. Each part is the difference between rounded running totals instead.
- **Reference images:** all of them change with the new sidebar link, so each has to be looked at.
- **The live app:** pushing this redeploys it. There is no migration, so the database is not touched.

## Proof

- **pytest:** what counts as late, as each month and as Later; closed deals left out; empty months; parts adding up to the dashboard's figure; refused without sign-in (the existing test covers every route).
- **Vitest:** the figures, the table under each group, empty, loading and error states.
- **Playwright:** the sidebar link opens the screen, the figures match the dashboard, a deal moved to Won leaves the forecast, and the screen fits at 1280 and 1440 px in both themes.
