# How to test each phase

Each phase has two parts: the automated tests, and a short manual check you do yourself in Chrome. Phases 0 to 2 are backend work, so their manual checks use the API page rather than screens. Screens start in Phase 3.

The steps for phases not yet built come from `docs/plan.md` and may be adjusted when the phase is built. This guide is updated as each phase is finished.

## Before you start

- Node.js 22.12 or later, uv and Google Chrome are installed.
- Run commands from the repo root.
- `npm run dev` starts the app. Open http://127.0.0.1:5173. Ctrl+C stops it.
- `npm run seed` puts the sample data back (8 organizations, 20 contacts, 31 deals). Run it first if you've been adding and deleting records.
- `npm test` runs every automated test. It must finish with no failures.

## Phase 0. Skeleton and tooling (built)

Automated: `npm test`. It runs the API types check, the backend tests, the frontend tests and one end-to-end test in Chrome.

Manual:
1. `npm run dev`. Wait for "Accountable is running at http://127.0.0.1:5173".
2. Open that address. You should see the Accountable panel with the brand fonts and "Backend connected".
3. Open http://127.0.0.1:8000/api/health. You should see `{"status":"ok","database":"ok"}`.
4. Press F12 and open the Console. There should be no red errors.
5. Ctrl+C in the terminal. Reload the page. It should no longer load.

## Phase 1. Data and records, backend (built)

Automated: `npm run test:backend`. The tests cover the entity rules, the database rules, create, edit and delete for all three record types, the delete counts, restart persistence and the sample data.

Manual, in the API page at http://127.0.0.1:8000/docs (with `npm run dev` running). Open an endpoint, choose "Try it out", fill in the body and choose "Execute".
1. `GET /api/deals` shows 31 deals. `GET /api/contacts` shows 20 and `GET /api/organizations` shows 8.
2. `POST /api/organizations` with `{"name": ""}`. You should get 422 with a message for `name`.
3. `POST /api/organizations` with `{"name": "Test Co"}`. You should get 201. Note the `id`.
4. `POST /api/deals` with that `organization_id`, `"stage": "proposal"`, `"value": 5000` and `"close_date": "2027-01-31"`. You should get 201 with `probability` 45 and `position` 0.
5. Repeat step 4 with `"contact_id"` set to a contact from a different organization. You should get 422 with a message for `contact_id`.
6. `GET /api/organizations/{id}/delete-impact` for an organization from the sample data. You should see counts of contacts, deals and activities.
7. `DELETE` the Test Co organization, then `GET` it. The delete returns 204 and the get returns 404.
8. Stop the app, start it again and repeat step 1. Your changes should still be there.
9. Delete `data/accountable.db`, start the app and check that step 1 shows the sample data again. Only do this if you don't need what is in your database.

## Phase 2. Stage changes, activities and dashboard, backend (not built)

Automated: `npm run test:backend`.

Manual, in the API page:
1. `POST /api/deals/{id}/move` with a new stage and an index. The response has the new stage, the stage's usual probability, and the close date set to today if the stage is Won or Lost.
2. `GET /api/activities?deal_id={id}` shows a "Moved from X to Y" entry.
3. `PATCH` that stage-change entry. You should get 409.
4. `POST /api/activities` with a follow-up date, then `GET /api/dashboard`. The follow-up shows in the follow-ups list and the overdue count is right.
5. Compare the dashboard figures with the deals list: open pipeline value, revenue won this month, and 6 months of won revenue and won deals.

## Phase 3. App shell and shared pieces (not built)

Automated: `npm run test:frontend` and `npm test`.

Manual:
1. Open each sidebar item (Dashboard, Pipeline, Deals, Contacts, Organizations). Each opens inside the same sidebar layout, and the active item is highlighted.
2. On the demo table, type in the search box and the rows filter as you type. Click a column heading to sort, and click again to reverse. The sorted column shows an arrow.
3. Open the demo dialog and the delete confirmation. Nothing is deleted until you confirm.
4. Check the look against `docs/mockups/mockup-1-calm.html`: fonts, colors, rounded panels with no outlines.

## Phase 4. Organizations, contacts and deals screens (not built)

Automated: `npm test`.

Manual, for each of Organizations, Contacts and Deals:
1. Search finds rows as you type. Sorting works on every column.
2. Add a record. Submit it empty first: each missing field shows a message next to it. Then fill it in and save. It appears in the table.
3. Edit it and delete it. The delete confirmation shows the counts of what else will be removed.
4. Refresh the page. Your changes are still there. Restart the app. They are still there.

Also:
- Contacts: the status filter (All, Lead, Qualified, Customer) works together with the search.
- Deals: the contact choice only lists people at the chosen organization. The probability starts at the stage's usual value. Open deals with a past close date show "Late".
- Click a name to open its page. Linked organizations, contacts and deals open their own pages.

## Phase 5. Activities and timelines (not built)

Automated: `npm test`.

Manual:
1. On a contact page, log a call with a follow-up date. It appears at the top of the timeline with its due date.
2. Mark the follow-up done. Edit the entry, then delete it.
3. On a deal page, change the deal's stage by editing it. A "Moved from X to Y" entry appears. It has no edit or delete button.
4. A contact's timeline also shows the entries of the deals they are main contact on.

## Phase 6. Pipeline board (not built)

Automated: `npm test`. It includes drag tests in Chrome.

Manual:
1. The board has six columns: New, Qualified, Proposal, Negotiation, Won, Lost. Totals are shown on the board and on each column.
2. Drag a card to another column. The totals change as you drop it, and the stage, probability and (for Won or Lost) close date change. Refresh: the card is still there.
3. Drag a card to a different place in its own column. Refresh: the order is kept.
4. Keyboard: Tab to a card, press Space, use the arrow keys, then press Space to drop.
5. Use the add button on a column. The new deal starts at that stage and appears at the top.
6. Late cards show "Late". Click a card to open the deal page.
7. Stop the backend while the board is open and drag a card. The card goes back and an error message shows.

## Phase 7. Dashboard (not built)

Automated: `npm test`.

Manual:
1. The four figures (open pipeline value, expected revenue, revenue won this month, overdue follow-ups) match what you'd work out from the deals list.
2. The line chart, bar chart and funnel show data for each of the last 6 months.
3. Move a deal to Won on the pipeline, then reload the dashboard. Revenue won this month and the charts change.
4. Mark a follow-up done in the follow-ups list. It leaves the list and the overdue count drops if it was overdue.
5. The recent activity list shows the 10 latest entries, including stage changes.

## Phase 8. Polish and sign-off (not built)

Automated: `npm test`. All four layers must pass.

Manual:
1. Visit every screen at 1280 and 1440 px wide. Nothing overlaps or is cut off.
2. The Console shows no errors on any screen.
3. Turn off the network (or Wi-Fi) and reload. Fonts, icons and charts still load.
4. Compare every screen with mockup 1 and the brand.
5. Try the empty states (delete all deals) and an error state (stop the backend). Run `npm run seed` to restore the sample data.
