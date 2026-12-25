# Plan traceability

This is a record of the MVP as planned. It is not updated by later changes; `docs/spec.md` describes the product today.

This table lists every requirement ID in `docs/spec.md` (53 in all, plus the five additions B1 to B4 and X1 at the end) and the phase of `docs/changes/mvp/plan.md` that delivers it. Where a requirement has a backend part and a screen part, both phases are listed. "Tests" names the files from the Proof section of the plan.

Phases: 0 Skeleton and tooling, 1 Data and records (backend), 2 Stage changes, activities and dashboard (backend), 3 App shell and shared pieces, 4 Organizations, contacts and deals screens, 5 Activities and timelines, 6 Pipeline board, 7 Dashboard, 8 Polish and sign-off.

## Table

| ID | Requirement | Phase | What is built | Tests |
|---|---|---|---|---|
| G1 | `npm run dev` starts both and prints the address | 0 | `scripts/dev.mjs`, root `package.json` | `smoke.spec.ts` |
| G2 | Works with no internet | 0, 8 | Fonts bundled from the start. Network-off check at the end. | `smoke.spec.ts` (blocks outside requests) |
| G3 | Every change is saved and survives refresh and restart | 1, 4, 5, 6, 7 | Backend writes in 1. Each screen that writes data in 4 to 7. | `test_migrations.py`, `test_organizations_api.py`, `test_contacts_api.py`, `test_deals_api.py`, `test_activities_api.py`, `records.spec.ts`, `pipeline.spec.ts` |
| G4 | `npm run seed` resets to sample data | 1 | `seed/data.py`, `seed/cli.py` | `test_seed.py`, `records.spec.ts`, `pipeline.spec.ts` |
| G5 | `npm test` runs everything and fails on any failure | 0 | Root `test` script, four checks (types, backend, frontend, end to end) | `npm test` itself, run at the end of every phase, and the API types check |
| G6 | Backend listens on `127.0.0.1` only | 0 | `main.py`, `config.py` | `test_api.py` |
| T1 | Search box on each table | 3, 4 | `DataTable` in 3. The three lists in 4. | `DataTable.test.tsx`, `records.spec.ts` |
| T2 | Click a heading to sort, click again to reverse | 3, 4 | `DataTable` in 3. The three lists in 4. | `DataTable.test.tsx`, `records.spec.ts` |
| T3 | Add button, edit and delete on each row, name opens the page | 4 | The three lists | `records.spec.ts` |
| T4 | One form for add and edit, with field messages | 3, 4 | `RecordDialog` in 3. The three forms in 4. | `Dialogs.test.tsx`, `records.spec.ts` |
| T5 | Delete confirmation lists what else is affected | 3, 4 | `DeleteConfirm` in 3. Delete-impact counts shown in 4. | `Dialogs.test.tsx`, `test_migrations.py`, delete-impact tests in the three `test_*_api.py` files, `records.spec.ts` |
| O1 | Organization fields | 1, 4 | Table and rules in 1. Form in 4. | `test_organizations_api.py`, `test_domain.py`, `records.spec.ts` |
| O2 | Organization page shows its contacts and deals | 4 | Organization detail page | `records.spec.ts` |
| O3 | Deleting an organization removes its contacts, deals and activities | 1, 4 | Delete rule and counts in 1. Confirmation text in 4. | `test_migrations.py`, `test_organizations_api.py`, `records.spec.ts` |
| C1 | Contact fields, organization and status required | 1, 4 | Table and rules in 1. Form in 4. | `test_contacts_api.py`, `test_domain.py`, `Dialogs.test.tsx`, `records.spec.ts` |
| C2 | Filter contacts by status, together with search | 4 | Status filter on the contacts list | `test_contacts_api.py`, `records.spec.ts` |
| C3 | Contact page: details, organization link, deals, timeline | 4, 5 | Page in 4. Timeline in 5. | `records.spec.ts`, `activities.spec.ts` |
| C4 | Deleting a contact clears it from deals and removes its activities | 1, 4 | Delete rule and counts in 1. Confirmation text in 4. | `test_migrations.py`, `test_contacts_api.py`, `records.spec.ts` |
| D1 | Deal fields, contact choice limited to the organization | 1, 4 | Table and rules in 1. Form and contact choice in 4. | `test_deals_api.py`, `test_domain.py`, `Dialogs.test.tsx`, `records.spec.ts` |
| D2 | A new deal starts at its stage's usual probability | 2, 4, 6 | Rule in 2. Deal form in 4. Add-in-column in 6. | `test_deals_api.py`, `records.spec.ts`, `pipeline.spec.ts` |
| D3 | A stage change sets the stage's probability, a hand-set one is kept until then | 2, 4, 6 | Rule in 2. Stage change from the deal form in 4. Drag in 6. | `test_pipeline_rules.py`, `test_move_api.py`, `test_pipeline_rules.py`, `stages.test.ts`, `records.spec.ts`, `pipeline.spec.ts` |
| D4 | Late deals show a "Late" label | 4, 6 | Late rule in the browser only (`utils`, built in 3). Deals table label in 4. Card label in 6. | `dates.test.ts`, `records.spec.ts`, `pipeline.spec.ts` |
| D5 | Deals table shows stage and probability | 4 | Deals list columns | `records.spec.ts`, `pipeline.spec.ts` |
| D6 | Deal page: details, links, timeline | 4, 5 | Page in 4. Timeline in 5. | `records.spec.ts`, `activities.spec.ts` |
| D7 | Moving to Won or Lost sets the close date to today | 2, 6 | Rule in 2. Seen on the board in 6. | `test_move_api.py`, `test_pipeline_rules.py`, `pipeline.spec.ts` |
| D8 | Deleting a deal removes its activities | 1, 4 | Delete rule in 1. Confirmation in 4. | `test_migrations.py`, `records.spec.ts` |
| P1 | One column per stage, each deal a card | 6 | Board, column, card | `pipeline.spec.ts`, `Chips.test.tsx` |
| P2 | Drop anywhere in a column and it stays after refresh | 6 | Drag logic, position function | `board.test.ts`, `test_pipeline_rules.py`, `pipeline.spec.ts` |
| P3 | Dragging works by keyboard | 6 | dnd-kit keyboard sensor | `pipeline.spec.ts` |
| P4 | A drop in another column changes stage and probability and adds an entry. A drop in the same column only reorders. | 2, 6 | Move function in 2. Drag in 6. | `test_move_api.py`, `test_pipeline_rules.py`, `pipeline.spec.ts` |
| P5 | Board and column totals and expected revenue | 6 | Totals from the cached deals | `board.test.ts`, `test_pipeline_rules.py`, `pipeline.spec.ts` |
| P6 | Totals change at once, a rejected move rolls back | 6 | Optimistic update | `board.test.ts`, `board.test.ts`, `pipeline.spec.ts` |
| P7 | Add a deal in a column, at that stage, at the top | 6 | Add button on each column | `test_deals_api.py`, `pipeline.spec.ts` |
| P8 | Card contents, Late label, click opens the deal | 6 | Card | `pipeline.spec.ts` |
| A1 | Log a note, call or email with an optional follow-up | 2, 5 | Rules in 2. Dialog on the contact and deal pages in 5. | `test_activities_api.py`, `test_domain.py`, `activities.spec.ts` |
| A2 | Mark a follow-up done, done ones leave the dashboard | 2, 5, 7 | Rule in 2. Timeline checkbox in 5. Dashboard list in 7. | `test_activities_api.py`, `test_dashboard_api.py`, `activities.spec.ts`, `dashboard.spec.ts` |
| A3 | Edit and delete notes, calls and emails | 2, 5 | Rules in 2. Buttons in 5. | `test_activities_api.py`, `Timeline.test.tsx`, `activities.spec.ts` |
| A4 | Timelines newest first, with follow-up status | 2, 5 | Query in 2. Timeline panel in 5. | `test_activities_api.py`, `Timeline.test.tsx`, `activities.spec.ts` |
| A5 | Stage changes add read-only entries | 2, 5 | Entry created in 2. Shown without edit or delete in 5. | `test_move_api.py`, `test_pipeline_rules.py`, `test_activities_api.py`, `test_domain.py`, `Timeline.test.tsx`, `activities.spec.ts` |
| H1 | Four summary figures | 2, 7 | Figures in 2. Tiles in 7. | `test_dashboard_api.py`, `dashboard.spec.ts` |
| H2 | Line chart of revenue won by month | 2, 7 | Series in 2. Chart in 7. | `test_dashboard_api.py`, `dashboard.spec.ts` |
| H3 | Bar chart of deals won by month | 2, 7 | Series in 2. Chart in 7. | `test_dashboard_api.py`, `dashboard.spec.ts` |
| H4 | Funnel by stage | 2, 7 | Values in 2. Funnel in 7. | `test_dashboard_api.py`, `dashboard.spec.ts` |
| H5 | Follow-ups list, overdue first, mark done in place | 2, 7 | List in 2. Panel in 7. | `test_dashboard_api.py`, `dashboard.spec.ts` |
| H6 | Ten most recent activities | 2, 7 | List in 2. Panel in 7. | `test_dashboard_api.py`, `dashboard.spec.ts` |
| H7 | Figures calculated by the backend and change with the data | 2, 7 | Dashboard endpoint in 2. Refetch after changes in 7. | `test_dashboard_api.py`, `dashboard.spec.ts` |
| S1 | Seed counts: 8 organizations, 20 contacts, 31 deals, about 40 activities | 1 | `seed/data.py` (activities added in 2) | `test_seed.py` |
| S2 | Seed deals by stage, 3 late | 1 | `seed/data.py` | `test_seed.py` |
| S3 | Seed activities, follow-ups due and overdue, stage-change entries | 2 | `seed/data.py` | `test_seed.py` |
| S4 | Every screen has data, every chart has data in each of the last 6 months | 2, 7, 8 | Seed data in 2. Charts checked in 7. Every screen checked in 8. | `test_seed.py`, `dashboard.spec.ts`, `screens.spec.ts` |
| L1 | Brand fonts, colors, surfaces and tone | 3, 8 | Tokens and shell in 3. Final check against mockup 1 in 8. | `Chips.test.tsx`, `money.test.ts`, `screens.spec.ts`, manual check |
| L2 | Light mode only, designed for 1280 px and up | 3, 8 | Shell in 3. Checked at 1280 and 1440 px in 8. | `screens.spec.ts`, manual check |
| L3 | Loading, empty and error state on every screen | 3, 8 | State components in 3, used by each screen as it is built. Checked in 8. | `screens.test.tsx`, `screens.spec.ts`, manual check |
| B1 | Breadcrumb on each detail page | After 8 | `Breadcrumbs.tsx`, `PageHeader` | `Breadcrumbs.test.tsx`, `screens.spec.ts` (breadcrumbs) |
| B2 | Colour on the three list pages and detail headers | After 8 | `Avatar.tsx`, `StatTiles.tsx`, `SectionBadge` | `screens.spec.ts` (reference images) |
| B3 | Dashboard tile, funnel and follow-up look | After 8 | `features/dashboard/*` | `DashboardPage.test.tsx`, `dashboard.spec.ts`, `screens.spec.ts` |
| B4 | Pipeline summary strip and closed-column caption | After 8 | `features/pipeline/Board.tsx`, `BoardCard.tsx` | `pipeline.spec.ts`, `screens.spec.ts` |
| X1 | Fixed test date and reference screenshots | After 8 | `clock.py`, `e2e/today.ts`, `e2e/baseline/` | `screens.spec.ts` |

## How this was checked

1. I read all 53 requirement IDs out of the tables in `docs/spec.md` with a script, so none was picked by eye.
2. The same script read the "Done when" lines of each phase in `docs/changes/mvp/plan.md` and expanded ranges such as "T1 to T5". Every ID was cited by at least one phase.
3. A citation shows an ID is mentioned, not that all of it is delivered. I went through each ID and asked whether it has a screen part as well as a backend part. That found gaps in the first version of the plan, listed below, and I fixed them in `docs/changes/mvp/plan.md`.

## Gaps found and fixed in the plan

| Gap | Fix in `docs/changes/mvp/plan.md` |
|---|---|
| O1, C1 and D1 were cited only in Phase 1, but their forms are built in Phase 4. | Phase 4 now cites O1, O3, C1, C4, D1 and D8 and says the forms and delete confirmations show the Phase 1 rules. |
| D2, D3, D4 and D7 were cited only in Phase 2, but the add-in-column, drag and card label are built in Phase 6. | Phase 6 now cites them. Phase 4 cites D1 to D6 for the deal form and table. |
| A2 (mark done) had no dashboard phase, and S4 (every chart has data) had no check beyond the seed. | Phase 7 now cites A2 and S4, and Phase 8 cites S4. |
| L3 (loading, empty and error states) had no test. | Added `screens.test.tsx` and an empty-state check in `screens.spec.ts`. |
| L2 asks for 1280 px and up, but the screens test only used 1440 px. | `screens.spec.ts` now runs at 1280 and 1440 px. |
| The end-to-end spec files weren't tied to a phase. | The Proof section now says which phase writes each file. |
| G1 says the command prints an address, and the plan didn't. | Phase 0 now says `npm run dev` prints it. |

## Changes after the first version

| Change | Effect on this table |
|---|---|
| "Late" is worked out in the browser only. The backend no longer sends or tests a late flag. | D4 is delivered in Phases 4 and 6, not Phase 2, and `test_deals_api.py` no longer covers it. |
| Validation is added to the entities and services. | `test_domain.py` is added to O1, C1, D1, A1 and A5. |
| Stage names, order and probabilities come from `shared/stages.json`. | `stages.test.ts` is added to D3. |
| Frontend types are generated from the backend and checked by `npm test`. | The types check is added to G5. |

## What this table doesn't prove

It shows each requirement has a place in the plan and a test named for it. It doesn't show the tests will be good, or that the screens will look right. That is what the end-to-end run and the check by hand in Chrome in Phase 8 are for.
