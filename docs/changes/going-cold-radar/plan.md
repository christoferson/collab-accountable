# Plan: going-cold radar

## Files that change

- **Backend:** `clock.py` (the local date of a moment), `repositories/activities.py` (each deal's latest activity), `services/insights.py`, `schemas/insights.py`, `routers/insights.py`.
- **Frontend:** new `features/insights/GoingCold.tsx`, its data hook, `InsightsPage.tsx`, the generated API types.
- **End to end:** `e2e/insights.spec.ts` and the Insights reference image.
- **Docs:** `docs/specs/insights.md`, `docs/specs/design.md`, `docs/spec.md`.

## Order of work

1. Backend: `GET /api/insights/going-cold`, with its tests.
2. Frontend: the panel, with its tests.
3. End to end, the reference image and the full check.

## Risks

- **Dates:** activities are stored as moments in UTC, and "today" is the local date (Japan on Render). The moment is turned into a local date before counting, or a morning call would count as the day before.
- **The live app:** no migration, so the database is not touched.

## Proof

- **pytest:** 20 days against 21, each kind of deal activity, a deal with none, contact activities not counting, closed deals left out, the order.
- **Vitest:** the rows, the links, the empty and error states.
- **Playwright:** logging a call on a listed deal takes it off the list.
