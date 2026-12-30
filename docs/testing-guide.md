# How to test each phase

Each phase has two parts: the automated tests, and a short manual check you do yourself in Chrome. Phases 0 to 2 are backend work, so their manual checks use the API page rather than screens. Screens start in Phase 3.

The steps for phases not yet built come from `docs/changes/mvp/plan.md` and may be adjusted when the phase is built. This guide is updated as each phase is finished.

## Before you start

- Node.js 22.12 or later, uv and Google Chrome are installed.
- Run commands from the repo root.
- `npm run dev` starts the app. Open http://127.0.0.1:5173. Ctrl+C stops it.
- Sign in as `dana@example.com` with any password. The API page at http://127.0.0.1:8000/docs also needs a token now.
- The dark mode switch and the API steps below describe the MVP as it was built. Today the theme is in the menu under your initials.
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

## Phase 2. Stage changes, activities and dashboard, backend (built)

Automated: `npm run test:backend`. The tests cover the move rules (order, renumbering, probability, close date, timeline entry, nothing changes if a move fails), activities and timelines, the dashboard figures against a small known data set, the shared expected-revenue cases, and the activity part of the sample data.

Manual, in the API page at http://127.0.0.1:8000/docs. Run `npm run seed` first so the sample data is fresh.
1. `GET /api/deals` and pick a deal in Proposal. Note its `id`, `probability` and `close_date`.
2. `POST /api/deals/{id}/move` with `{"stage": "negotiation", "index": 0}`. The response has stage `negotiation`, probability 70 and the same close date.
3. `GET /api/activities?deal_id={id}`. The newest entry is "Moved from Proposal to Negotiation".
4. Move the same deal to `won`. The close date becomes today and the probability 100.
5. `PATCH /api/deals/{id}` with `{"stage": "qualified"}`. It goes through the same rules: probability 20, a new "Moved from Won to Qualified" entry, top of the column.
6. Try `{"stage": "new", "index": 99}` on the move endpoint. You should get 422 and nothing changes.
7. `PATCH` or `DELETE` a "Moved from ..." entry in `/api/activities/{id}`. You should get 409.
8. `POST /api/activities` with `{"type": "call", "description": "Test", "contact_id": 1, "follow_up_date": "<a date 3 days from today>"}`. It appears in `GET /api/dashboard` under `follow_ups`, with `overdue` false. `PATCH` it with `{"done": true}` and it leaves the list.
9. `GET /api/dashboard` and compare with `GET /api/deals`: `open_pipeline_value` is the sum of New to Negotiation values, `months` has six entries, and `revenue_won_this_month` matches the Won deals closing this month.
10. Move a deal to Won, then `GET /api/dashboard` again. `revenue_won_this_month` goes up by that deal's value and `open_pipeline_value` goes down by the same amount.

## Phase 3. App shell and shared pieces (built)

Automated: `npm run test:frontend` (types and Vitest) and `npm test`. The tests cover the formatters, the late check, board totals against the shared expected-revenue cases, the delete text, the API client, the refetch-after-any-change rule, the table, both dialogs, the chips and states, and that every route opens inside the shell. The end-to-end tests check the same in Chrome.

Manual (`npm run dev`, then http://127.0.0.1:5173):
1. Click each sidebar item (Dashboard, Organizations, Contacts, Deals, Pipeline). Each opens inside the same sidebar layout, the current item is Sea Green, and the sidebar stays put. The detail addresses, such as `/deals/5`, open in the shell too.
2. Open http://127.0.0.1:5173/deals. (In Phase 3 a temporary page showed these pieces. It was removed in Phase 8, and the Deals list uses the same pieces.)
3. Type `fleet` in the search box. The rows filter as you type. Clear it and all 31 come back. Type `zzz` to see the "Nothing matches" message.
4. Click the Name heading. The rows sort A to Z and the heading shows an up arrow. Click again and they reverse, with a down arrow. Try Value and Close date too.
5. Money shows as `$48,000 USD` in the number font. Three open deals show a red "Late" label next to their close date. Stage chips use one color per stage.
6. Click "New record", then Save with the name empty. A message appears under the field and the dialog stays open. Type a name and Save. The dialog closes. Escape also closes it.
7. Click a trash icon. The confirmation says what else is deleted and has a red "Delete organization" button. Cancel closes it. Cancel, unless you want to delete that deal.
8. Stop the backend (Ctrl+C on `npm run dev`, then start only the frontend with `npm run dev --workspace frontend`) and reload the Deals page. The table area shows the error message with a "Try again" button.
9. The console (F12) shows no errors on any screen.

## Phase 4. Organizations, contacts and deals screens (built)

Automated: `npm test`. The Vitest tests cover the form rules, each list, the add, edit and delete flows with their messages, the status filter, the deal form's probability and contact choice, and the detail pages. The end-to-end tests do the same in Chrome against the sample data, and put the test database back to the sample data before each test.

Manual (`npm run seed`, `npm run dev`, then http://127.0.0.1:5173). Do each of these for Organizations, Contacts and Deals:
1. Type in the search box. Rows filter as you type, across every column. Click each column heading to sort, and click again to reverse.
2. Click the add button and press the save button with nothing filled in. Each missing field shows a message beside it and nothing is saved. Fill the form in and save. The new row appears, and the dialog closes.
3. Click the pencil on a row. The form has the row's values. Change something and save. The row changes.
4. Click the bin on a row. The confirmation says what else is deleted. Cancel and nothing happens. Delete again and confirm. The row goes.
5. Refresh the page. Every change is still there. Stop the app, start it again, and check once more.
6. Click a name. Its page opens with its details and linked records, and each link opens its own page. Edit and delete work from the page, and a delete returns you to the list.

Also check:
- **Organizations:** deleting Northwind Logistics says "This also deletes 3 contacts, 4 deals and N activities." After you confirm, its contacts and deals are gone from their lists.
- **Contacts:** the Lead, Qualified and Customer buttons filter the table (6, 7 and 7 people), and they work together with the search box. Deleting Dana Whitfield says her deals stay with no main contact. The deals are still in the Deals list, with a dash in Main contact.
- **Deals:** in the new deal form, Main contact is off until you choose an organization, and then lists only the people there. The probability starts at 5% for New and follows the stage you pick (Proposal 45%, Negotiation 70%, Won 100%, Lost 0%). Type your own probability and it stays until you change the stage. Value must be whole dollars. Edit a deal and change its stage, and the table shows the new stage and its usual probability. Three open deals show a red "Late" label next to their close date.

Added after Phase 8 (colour and breadcrumbs):
- Organizations, Contacts and Deals each show a coloured icon beside the title and a row of summary tiles above the list (counts, status counts, deal values). Organizations also show coloured initials beside each name.
- On a detail page, a breadcrumb above the title (for example "Deals > Site photo archive") links back to the list. Click it and you land on the list.

Reference screenshots:
- `e2e/baseline/` holds one reference image per screen (1440 px wide, Windows, Chrome). `npm test` compares each screen with its image and fails if it looks different.
- The end-to-end tests run on a fixed date, Monday 15 June 2026, so the sample data and the images do not change from day to day. The backend reads `ACCOUNTABLE_FIXED_NOW` for this, and the browser clock is set to the same moment. Normal use never sets it.
- When a change to how a screen looks is on purpose, run `npm run test:e2e:update`, look at the new images in `e2e/baseline/` and stage them with the change.

## Phase 5. Activities and timelines (built)

Automated: `npm test`. The Vitest tests cover the activity form rules, the timeline (order, types, follow-up status, mark done, log, edit, delete, and no buttons on stage changes). The end-to-end tests cover the same flows in Chrome against the sample data.

Manual (`npm run seed`, `npm run dev`):
1. Open Contacts, then Dana Whitfield. The Timeline panel lists her entries newest first, each with a type icon, the description, when it happened, and any follow-up status.
2. Click "Log activity". Save with the description empty. A message appears beside it and nothing is saved. Choose Email, write a description, set "Follow up by" a few days from now, and save. It appears at the top with "Follow up by ...".
3. Tick the box beside the follow-up. It changes to "Done, was due ...". Refresh and it stays done. Untick it to undo.
4. Click the pencil on the entry, change the description and save. Then click the bin, Cancel, and check it is still there. Delete it again and confirm. It goes, and stays gone after a refresh.
5. Try a follow-up date before the day the activity happened. The form refuses it with a message.
6. Open Deals, then Invoice automation. Its follow-up shows "Overdue, was due ..." in red.
7. Open Fleet tracking rollout, click Edit, change the stage to Negotiation and save. A "Moved from Proposal to Negotiation" entry appears at the top of the timeline, with no edit or delete buttons. The probability shows 70%.
8. Open Contacts, then Marcus Odell, who is the main contact on that deal. His timeline includes the deal's entries, such as "Moved from Proposal to Negotiation", with a link to the deal.
9. Log a note on a deal (for example Clinic booking system). It shows on the deal's timeline.

## Phase 6. Pipeline board (built)

Automated: `npm test`. The Vitest tests check the pure move logic (positions, probability, close date, edges, totals). The end-to-end tests drag with real mouse movements in Chrome and with the keyboard, and check the result in the API after a refresh.

Manual (`npm run seed`, `npm run dev`, then http://127.0.0.1:5173/pipeline):
1. The board has six columns: New, Qualified, Proposal, Negotiation, Won, Lost. Each column shows its count and value, and the four open ones show expected revenue. The top of the page shows the open pipeline value and expected revenue (about $376,500 and $170,975 USD with the sample data).
2. Cards show the deal name, organization, value, probability and close date. Three open cards show a red "Late" label.
3. Drag a card from New to Qualified with the mouse. The card moves, its probability changes to 20%, and both column totals and the board totals change at once. Refresh: it is still there.
4. Drag a card to the middle of a column, and then to the top and bottom. Refresh each time: the order is kept.
5. Drag a card up or down within its own column. Only the order changes: the probability stays the same.
6. Drag a late card (Analytics package) onto Won. It stops being late, shows 100%, and its close date is today (open its page to see).
7. Open a moved deal's page. Its timeline has "Moved from X to Y".
8. Keyboard: press Tab until a card is focused. Press Space to pick it up, the arrow keys to move it (left and right between columns, up and down within one), and Space to drop it. Escape puts it back. A screen reader announces each step.
9. Click the + on a column. The deal form opens with the stage fixed to that column and the probability at its usual value. Save: the new card is at the top of the column.
10. Click a card's name. The deal page opens. Dragging a card does not open it.
11. A move the server refuses puts the card back and shows a red message. That is hard to cause by hand, so an automated test makes the server refuse and checks it.

## Phase 7. Dashboard (built)

Automated: `npm test`. It runs 8 Vitest tests on the screen and 5 Playwright tests: the figures match the API, both charts have data in each of the 6 months, hovering the line shows the exact figure, a follow-up is marked done, and moving a deal to Won changes the figures.

Manual (start the app with `npm run dev`, open the Dashboard):
1. The four figures match the data. Open pipeline is the sum of the Value column for New to Negotiation on the Deals list. Overdue follow-ups is the number in the Overdue group.
2. The revenue line chart and the deals bar chart show 6 months, oldest on the left, each with a point or bar. Hover a point: a dark box gives the month and the exact amount in USD.
3. The funnel has five rows (New to Won). Each row's value is the total of deals at that stage or later, so the values only go down.
4. Open Pipeline, drag a deal to Won, then go back to the Dashboard. Won this month, the last point of the line chart, the last bar and the funnel have all changed.
5. Tick a follow-up in the Follow-ups panel. It leaves the list. If it was overdue, the Overdue follow-ups figure drops by one.
6. Recent activity lists the 10 latest entries, including stage changes. A name links to its deal or contact.
7. Stop the backend and reload: the dashboard shows an error with a retry button.

## Phase 8. Polish and sign-off (built)

Automated: `npm test`. All four layers must pass. `e2e/screens.spec.ts` opens every screen at 1280 and 1440 px and checks that nothing sticks out sideways, saves a screenshot of each to `docs/screenshots/` when run by `npm run test:e2e:update`, checks that the app asks nothing from the internet, and checks the not-found page and a backend error with retry.

Manual:
1. Visit every screen at 1280 and 1440 px wide. Nothing overlaps or is cut off. The screenshots in `docs/screenshots/` show each screen at 1440.
2. The Console shows no errors on any screen.
3. Turn off the network (or Wi-Fi) and reload. Fonts, icons and charts still load.
4. Compare every screen with mockup 1 and the brand.
5. Try the empty states (delete all deals) and an error state (stop the backend). Run `npm run seed` to restore the sample data.
6. Type a made-up address such as `/nowhere`. It says "Page not found" and the sidebar still works.

## Sign-in, search and the user menu (built)

Automated: `npm test`. The backend tests cover the token checks, who added and changed each record, the seed confirmation and serving the built app. The end-to-end tests run against the built app and cover signing in and out, search, the three themes and the reference images.

Manual, locally (`npm run dev`):
1. Open http://127.0.0.1:5173/deals/1. The sign-in screen shows. Sign in as `dana@example.com` and you land on that deal.
2. The deal's details end with "Added by" and "Last changed by".
3. Type part of a name in the search box. Matches show under Organizations, Contacts and Deals. Choose one with the arrow keys and Enter, or click it. Escape closes the list.
4. Click your initials. Your name and email show. Choose Dark, then System, and change your computer's theme: the app follows. Reload: the choice is kept.
5. Sign out. The sign-in screen shows, in the theme you chose.

Manual, as deployed (`npm run build`, then `npm start`, with `.env` filled in; then the same at the `onrender.com` address):
1. Open http://127.0.0.1:8000 and sign in with your own Supabase email and password.
2. Add a deal and move it on the Pipeline. Your name shows as who added it.
3. Search, change the theme and sign out.
4. Open http://127.0.0.1:8000/docs. It shows the app, not the API page.
