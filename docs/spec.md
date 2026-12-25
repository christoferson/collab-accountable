# Accountable spec

This spec describes the whole product as it stands today. It uses the stack in `docs/TECH_STACK.md` and the look in the brand guidelines (`.claude/skills/brand`).

## The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a sales CRM for one salesperson, running on their own computer and used every day. The rest of the sales team joins later. It talks to no other system. It should feel sharp, modern and professional, and be a pleasure to use.

It has five sections:

| Section | What it is for |
|---|---|
| Dashboard | The landing page: how sales are going at a glance |
| Organizations | The companies we do business with, with their contacts and deals |
| Contacts | The people we deal with, including leads and customers, each with a timeline |
| Deals | The potential sales, each with a timeline |
| Pipeline | The deals as cards on a board, one column per stage |

## Records

**Organization**: a company. It has many contacts and many deals.

**Contact**: a person, at one organization. A lead is a contact with the lead status, so there's no separate list of leads.

**Deal**: a potential sale, with one organization and optionally a main contact who works there.

**Activity**: something that happened, or needs to happen, with one contact or one deal. It is a note, call or email, or an automatic stage-change entry. It may have a follow-up date.

| Record | Field | Rules |
|---|---|---|
| Organization | name | Required, up to 200 characters |
| | website, industry, notes | Optional, up to 300, 100 and 5000 characters |
| Contact | name | Required, up to 200 characters |
| | organization | Required |
| | status | Required: lead (the form's default), qualified or customer |
| | email | Optional, up to 254 characters, must look like an email address |
| | phone, job title | Optional, up to 50 and 100 characters |
| Deal | name | Required, up to 200 characters |
| | organization | Required |
| | main contact | Optional, from people at that organization |
| | stage | Required: New, Qualified, Proposal, Negotiation, Won or Lost |
| | value | Required, whole US dollars, 0 to 2,000,000,000 |
| | probability | 0 to 100. Starts at the stage's usual value |
| | close date | Required. Expected date while open, actual date once Won or Lost. A past date is allowed |
| Activity | type | Note, call or email |
| | description | Required, up to 5000 characters |
| | when it happened | Date and time, now by default |
| | follow-up date | Optional, not before the day the activity happened |
| | done | For follow-ups |

Text is trimmed, and an empty optional box means no value.

## Requirements

### General

| ID | Requirement |
|---|---|
| G1 | `npm run dev` starts the backend and frontend together on Mac, Linux and Windows. Opening the address it prints (`http://127.0.0.1:5173`) lands on the dashboard. |
| G2 | The app works with no internet connection. Fonts, icons and chart code are all bundled. |
| G3 | Every create, edit, delete, move and mark-done change is saved to the database at once and survives a refresh and a restart. |
| G4 | `npm run seed` replaces all data with the sample data. |
| G5 | `npm test` runs the API types check and the backend, frontend and end-to-end tests, and fails if any fails. Tests use their own database. |
| G7 | `npm run check` fails if any of these fails: Prettier and ESLint (recommended TypeScript, React Hooks and accessibility rules), ruff format and ruff check, a cyclomatic complexity over 15 in any function, tsc, ty, gitleaks, `npm test`, or unit test coverage under 80%. `npm run check:quick` runs the same without the end-to-end tests, and `npm run format` fixes the formatting. |
| G8 | A git pre-commit hook (lefthook) formats the staged files, then runs lint, types and a gitleaks scan of the staged changes, without tests. For the coding agent, a hook runs `npm run check:quick` when a turn ends and sends a failure back once. It skips the check when nothing but Markdown, text or HTML files has changed since the last commit, though HTML under `frontend/` still counts as code. Another hook blocks edits to `.env`. The `.env` block on shell commands catches the usual ways of writing to it, not every way. |
| G6 | There is no sign-in, so the data must not be reachable from elsewhere. The backend listens on `127.0.0.1` only, and refuses requests whose Host header is not `127.0.0.1` or `localhost`. |

The supported browser is the latest Chrome on a laptop or desktop. Other browsers are not checked.

`npm run dev` needs Node.js 22.12 or later and uv. It installs the npm and Python packages on first start if they're missing, stops with a plain message if uv is missing or a port is in use, and takes `FRONTEND_PORT` and `BACKEND_PORT` (5173 and 8000).

### Tables (organizations, contacts, deals)

| ID | Requirement |
|---|---|
| T1 | Each table has a search box that filters rows as you type, across every column except the actions, ignoring case. A deal's value is searched as plain digits. |
| T2 | Clicking a column heading sorts by it. Clicking again reverses it. The sorted column shows an arrow. Text sorts ignoring case, numbers by size, stages in pipeline order and empty values last. |
| T3 | Each table has a button to add a record, and each row has edit and delete icon buttons with tooltips and accessible names. Clicking a record's name opens its page, including names of linked records. |
| T4 | Add and edit use the same form in a dialog. Forms show a message next to any invalid field and don't save until it is fixed. |
| T5 | Delete opens a confirmation that says what will also be deleted or cleared, with counts. Nothing is deleted until the user confirms, and the button can't be pressed until the counts have loaded. |

| List | Columns | Summary tiles above the table |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Deals | Organizations, contacts, deals |
| Contacts | Name, Organization, Job title, Email, Phone, Status | Contacts, leads, qualified, customers |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Open deal value, won value, late deals |

### Organizations

| ID | Requirement |
|---|---|
| O1 | Fields as in "Records". |
| O2 | The organization page shows its details, its contacts (name, job title, status) and its deals (name, value, close date, late label, stage). Each linked record opens its own page. |
| O3 | Deleting an organization deletes its contacts, its deals and all their activities. The confirmation lists the counts of each. |

### Contacts

| ID | Requirement |
|---|---|
| C1 | Fields as in "Records". |
| C2 | The contacts table can be filtered by status (All, Lead, Qualified, Customer). The filter works together with search. |
| C3 | The contact page shows details, a link to the organization, the deals they are the main contact on, and a timeline. |
| C4 | Deleting a contact deletes their activities and clears them as main contact on any deals, which stay. The confirmation says so. |

A contact who is the main contact on any deal can't be moved to another organization. The form says: "This person is the main contact on <deals>. Change or clear the main contact there first."

### Deals

| ID | Requirement |
|---|---|
| D1 | Fields as in "Records". |
| D2 | When a deal is created, its probability starts at its stage's usual value. The user can overwrite it. |
| D3 | When a deal's stage changes, by drag or by edit, its probability takes the new stage's usual value. In the form, the box updates when the stage is picked. A probability set by hand stays until the stage changes. |
| D4 | A deal is late when its stage is not Won or Lost and its close date is before today. Late deals show a "Late" label in the deals table, on the pipeline card, on the deal page and in the deal lists on organization and contact pages. |
| D5 | The deals table shows stage and probability for each deal. |
| D6 | The deal page shows details, organization and main contact links, and a timeline. |
| D7 | Moving a deal to Won or Lost sets its close date to today, so revenue won lands in the month it was won. Moving it back to an open stage keeps that date, which can make the deal late straight away. |
| D8 | Deleting a deal deletes its activities. |

Usual probabilities are New 5%, Qualified 20%, Proposal 45%, Negotiation 70%, Won 100% and Lost 0%.

The main contact choice offers only people at the chosen organization, and changing the organization clears a contact from elsewhere. The backend refuses any other combination.

When an edit changes the stage, the deal goes to the top of its new column, the new stage's usual probability replaces any probability sent with the edit, and D7 applies.

### Pipeline

| ID | Requirement |
|---|---|
| P1 | One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Each deal is a card. |
| P2 | A card can be dragged to another column or to another place in its own column. It can be dropped at any position, and it stays there after a refresh. |
| P3 | Dragging works with the keyboard as well as the mouse, and each step is announced to screen readers. |
| P4 | A drop to another column changes the deal's stage and probability (D3), applies D7 and adds a timeline entry (A5). A drop within the same column only changes order. |
| P5 | Each column header shows the stage, count, total value and an add button. Open columns also show expected revenue. Won and Lost say "Closed deals". |
| P6 | Cards and totals update as soon as a card moves, before the server replies. If the server rejects the move, the card goes back and an error message shows, which can be dismissed. |
| P7 | A column's add button opens the deal form with the stage fixed to that column. |
| P8 | Cards show deal name, organization, value, probability and close date. Late cards show a "Late" label. Clicking a card's name opens the deal page. |

A new deal goes to the top of its stage's column, wherever it was added.

### Activities and follow-ups

| ID | Requirement |
|---|---|
| A1 | From a contact page or a deal page the user can log an activity (fields as in "Records"). |
| A2 | A follow-up has a done checkbox. Done follow-ups leave the dashboard. |
| A3 | Notes, calls and emails can be edited and deleted. Deleting asks first. Removing the follow-up date also clears "done". |
| A4 | Timelines list entries newest first. Each entry shows type icon, description, when it happened, and follow-up status (due date, overdue or done). |
| A5 | Each change of stage adds an entry such as "Moved from Proposal to Negotiation" to the deal's timeline. These entries can't be edited or deleted by hand, so the timeline stays true. They are deleted with their deal. |

A contact's timeline holds the contact's own activities and those of deals where they are the main contact, each labeled with the deal name. An activity is logged on one record only.

### Dashboard

| ID | Requirement |
|---|---|
| H1 | Four summary tiles: open pipeline value, expected revenue, revenue won this month (with the number of deals) and overdue follow-ups (with the age of the oldest). |
| H2 | A line chart of revenue won per month for the last 6 months. |
| H3 | A bar chart of deals won per month for the last 6 months. |
| H4 | A funnel of the pipeline by stage, showing value at each stage. |
| H5 | A list of follow-ups not marked done: overdue first, then those due in the next 14 days. Each links to its deal or contact and can be marked done in place. |
| H6 | A list of the 10 most recent activities, including stage changes, across all records, each linking to its deal or contact. |
| H7 | Every figure is calculated from the stored data by the backend. Marking a deal Won or adding a follow-up changes the figures the next time the dashboard loads. |

How the figures are worked out:

- **Open pipeline value**: sum of `value` for deals not Won or Lost.
- **Expected revenue**: for the same deals, add up `value × probability` as whole numbers, divide the total by 100 and round half up, once, at the end. The board uses the same rule, and both sides are tested against `shared/expected-revenue-cases.json`.
- **Revenue won this month**: sum of `value` for Won deals with a close date in the current month.
- **Overdue follow-ups**: count of activities with a follow-up date before today and not done.
- **Revenue and deals won by month**: the last 6 calendar months including this one, by the close date of Won deals, with zero for months with none.
- **Funnel**: for each of New, Qualified, Proposal, Negotiation and Won, the value of deals at that stage or a later one, leaving out Lost. No stage history is kept, so it is a view of the current pipeline and not a conversion history.

### Sample data

| ID | Requirement |
|---|---|
| S1 | The database is filled when it is new, and by `npm run seed`. 8 organizations in different industries, 20 contacts (6 leads, 7 qualified, 7 customers), 31 deals and 47 activities (27 stage-change entries and 20 logged ones). |
| S2 | Deals: 4 New, 4 Qualified, 4 Proposal, 3 Negotiation, 12 Won spread over the last 6 months with at least one in every month, 4 Lost spread over the last 6 months. Open deals have close dates over the next 3 months, and 3 of them are late. |
| S3 | Activities: spread over the last 60 days across contacts and deals. At least 5 follow-ups are due in the next 14 days, at least 3 are overdue, and a few are done. Deals have stage-change entries that fit their current stage. |
| S4 | Every screen has data. Every chart shows non-zero data in each of the last 6 months. |

Dates in the sample data are offsets from today, so they change between resets.

### Look and feel

| ID | Requirement |
|---|---|
| L1 | Fonts, colors, surfaces and tone follow the brand guidelines, which take priority over any other design guidance. |
| L2 | Light mode and dark mode. Designed for 1280 px wide and up. Nothing is built for phones. |
| L3 | Every screen has a loading state, an empty state and an error state with a way to try again. |
| L4 | A labeled "Dark mode" switch at the bottom of the sidebar, under the five sections, turns dark mode on and off on every page. It works with the keyboard and tells screen readers whether it is on. |
| L5 | Light mode is the default. The device's dark mode setting is not followed. |
| L6 | The choice is remembered in the browser, not in the database, and survives a reload and a restart. A saved dark choice applies from the first paint, with no flash of light. A different browser, a different address (such as `localhost` or another port) or cleared browser data starts in light mode. |
| L7 | Every screen follows the mode, including charts, tooltips, dialogs, messages, loading, empty and error states, scrollbars and the browser's own date pickers and dropdowns. |

Every screen should be sharp, modern and professional, and the dashboard visually stunning. The product owner judges this by looking at it in the browser.

### Screen details

| ID | Requirement |
|---|---|
| B1 | Each detail page (organization, contact, deal) shows a breadcrumb above its title, such as "Deals > Fleet tracking rollout". Earlier steps are links back to the list, and the current page is plain text. |
| B2 | The list pages have a colored icon badge beside the title (Organizations Sea Green, Contacts Coral, Deals Marigold) and the summary tiles above. The Organizations list and the organization and contact pages show initials in a colored circle. |
| B3 | The dashboard tiles each have a colored icon. The funnel rows sit close together with a stage chip on the left. The follow-ups panel scrolls inside itself after 420 px, and each item shows a pill ("9 days overdue", "Due today", "Tomorrow", a date). |
| B4 | The Pipeline has a summary strip of four tiles: open pipeline, expected revenue, late deals and open value by stage. |
| X1 | End-to-end tests run on a fixed date, Monday 15 June 2026 (`ACCOUNTABLE_FIXED_NOW` for the backend, a fixed clock in the browser), and compare each screen at 1440 px with a reference image in `e2e/baseline/`. `npm run test:e2e:update` replaces the images when a change in look is on purpose. The images were taken on Windows with Chrome. |

## Screens

**Shell.** A sidebar, 240 px wide, with the name, the tagline "Your sales at a glance." and the five sections, with the "Dark mode" switch at the bottom, and a content area beside it.

| Address | Screen |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Organizations list and page |
| `/contacts`, `/contacts/:id` | Contacts list and page |
| `/deals`, `/deals/:id` | Deals list and page |
| `/pipeline` | Pipeline |
| anything else | "Page not found" |

**Dashboard.** The date at the top right, then a 12-column grid: four tiles; the revenue line chart (7 columns) and deals bar chart (5); the funnel (7) and follow-ups (5); recent activity (12), in two columns with how long ago each happened. Chart marks are solid brand colors (revenue Cerulean with a flat tint under the line, deals won Sea Green with the number above each bar). Hovering a mark shows the exact figure. Each chart also has a hidden table of its figures for screen readers. The funnel is centered bars whose width shows the value.

**Lists.** A title and add button, the summary tiles, then a panel holding the search box, the status filter (contacts only) and the table.

**Detail pages.** A header with the breadcrumb, name, edit and delete buttons. Below it, a details panel, panels for linked records, and the timeline with a "Log activity" button on contact and deal pages. A record that doesn't exist says so and offers a way back to the list.

**Pipeline.** The summary strip, then six columns holding cards. In light mode each column is a darker tint of the page; in dark mode it is a lighter tint, so the black cards stand out. Columns are at least 176 px wide and the board scrolls sideways when they don't fit. While dragging, the card lifts with a shadow and leaves a gap where it will land.

**Dialogs.** Forms and delete confirmations are centered on a dimmed backdrop. The delete button is Raspberry with white bold text and names the record type ("Delete organization").

## Brand applied

**Fonts.** Instrument Sans for headings and body. JetBrains Mono for money, counts, percentages, dates in tables and IDs. Instrument Serif only for the tagline. All are installed as npm packages.

**Surfaces.** Sidebar, panels, cards and dialogs have rounded corners, no outlines and a very soft shadow. No single-edge borders. Table rows are separated by spacing and a faint tint on hover.

| | Light mode | Dark mode |
|---|---|---|
| Page | `#F0F4F5` | `#04232E` |
| Sidebar, panels, cards, dialogs | White | Black |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text | A lighter tint of Midnight | A dimmer shade of Sea Mist |

All colors are defined in one place, as tokens with a value for each mode. Screens use the tokens and don't override colors for dark mode one by one. Brand-colored fills and the text on them are the same in both modes, except the Lost stage chip.

| Use | Color |
|---|---|
| Primary button, active navigation item | Sea Green fill, Midnight text |
| Secondary button | The panel color, with a Sea Mist fill on hover in light mode and a dark tint in dark mode |
| Links and information | Cerulean |
| Late, overdue, delete, errors | Raspberry |
| Success, done | Sea Green, darkened in light mode where it colors small text |

| Stage | Chip, used the same way in the funnel and pipeline |
|---|---|
| New | Sea Mist, Midnight text |
| Qualified | Cerulean, white text |
| Proposal | Marigold, Midnight text |
| Negotiation | Coral, Midnight text |
| Won | Sea Green, Midnight text |
| Lost | Midnight, white text. In dark mode, slate grey `#4A6672`, white text |

The stage colors break the brand's usual order so that Raspberry keeps one meaning. Contact status chips use Sea Mist (lead), Cerulean (qualified) and Sea Green (customer).

White text on Cerulean (3.96 to 1) and Raspberry (3.62 to 1) is under the usual 4.5 to 1 contrast target. The product owner chose to keep the brand colors, in both modes. These fills are the only exceptions: all other text in dark mode, including links and red warning text, reaches at least 4.5 to 1, using lighter shades of the brand colors where needed.

**Money.** Always shown with its currency, in full (`$48,000 USD`). Chart axes use a short form (`$48k`) with "USD" labeled beside the chart.

**Dates.** Such as "15 Jun 2026", with the time on timelines.

**Tone.** Plain business English, short labels, no exclamation marks. Error text says what went wrong and what to do.

## Design

### Repository layout

```
package.json     npm scripts; "frontend" is a workspace
pyproject.toml   Python dependencies (uv)
shared/          stages.json and expected-revenue-cases.json, read by both sides
scripts/         dev.mjs (npm run dev) and api-types.mjs
backend/
  app/           main, config, clock, routers, schemas, services, domain,
                 repositories, db (with migrations), seed
  tests/         pytest
frontend/src/    api, components, features, utils, styles (Vitest tests beside the code)
e2e/             Playwright tests and baseline images
data/            SQLite files (git-ignored)
docs/
```

### Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables, sorting and search | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit |
| Forms and validation | React Hook Form with Zod |
| Dialogs | Radix UI primitives |
| Styling | Tailwind CSS, with the brand set as design tokens for light and dark |
| Icons | lucide-react |
| Dates | date-fns |
| Fonts | `@fontsource` packages |
| Backend validation | Pydantic |
| Database migrations | Alembic |
| Frontend API types | openapi-typescript |

### Data model

All tables use an integer `id`. SQLite foreign keys are switched on for every connection, so the database enforces the delete rules.

- **organizations**: `name`, `website`, `industry`, `notes`, `created_at`.
- **contacts**: `name`, `email`, `phone`, `job_title`, `status`, `organization_id` (cascade delete), `created_at`.
- **deals**: `name`, `organization_id` (cascade delete), `contact_id` (set to empty on delete), `stage`, `value`, `probability`, `close_date`, `position` (order within the stage, 0 is the top), `created_at`.
- **activities**: `type` (note, call, email, stage_change), `contact_id`, `deal_id` (both cascade delete, exactly one set), `description`, `occurred_at`, `follow_up_date`, `done`.

Stage, status and type are text columns with a check constraint. Probability and value have range checks. `position` is not unique: a column is renumbered from 0 in one transaction. Foreign keys, `deals (stage, position)` and `activities (follow_up_date, done)` are indexed.

`created_at` and `occurred_at` are stored in UTC, sent as ISO 8601 with a `Z` and shown in local time. `close_date` and `follow_up_date` are plain calendar dates. "Today" for the backend is the local date of the computer, read from `clock.py`.

### Backend layers

Each layer only calls the ones below it.

| Layer | Holds | Rule |
|---|---|---|
| `routers/`, `schemas/` | Routes, request and response models | No database statements |
| `services/` | One function per use case | Receives the request's connection and builds the repositories it needs. Shared rules sit in helper modules |
| `domain/` | Entities as frozen dataclasses that check their own rules, `Stage` (from `shared/stages.json`), errors, column reordering, expected revenue | Plain Python with no database or web imports |
| `repositories/` | One class per record type, plus dashboard queries | The only code that builds SQLAlchemy Core statements (no ORM). Returns entities, not rows |
| `db/` | Engine, table definitions, migrations | |

Each request gets one connection and one transaction, committed before the response is sent and rolled back on any error. A stage change, its renumbering and its timeline entry therefore succeed or fail together.

Validation has three places:

| Where | What it checks |
|---|---|
| `schemas/` | Types, required fields, lengths, ranges, date format, no unknown fields |
| `domain/` | Rules about one record that are always true. For follow-up dates the backend allows one day of slack, because the time is stored in UTC and the date is picked in local time. The form checks the exact local day |
| `services/` | Rules that need the database: linked records exist, the main contact works at the organization, stage-change entries are read-only, a move index is within the column |

Services check for themselves, because the seed script goes through them too. The frontend's checks only answer quickly; the backend is the authority.

There are no facades: the app has one client, and the services are already the single way in to the rules.

### Database and migrations

- The schema is defined in `db/tables.py` and created only by Alembic, in batch mode. Every change to the tables is a new migration (`npm run db:revision -- "message"`), so data survives an upgrade.
- On startup the app upgrades to the latest version, and loads the sample data if the database is new.
- Before applying a pending migration to an existing SQLite database, the app copies the file to `<name>.bak` (such as `accountable.db.bak`). If a migration fails, the app stops with a plain message naming the backup.
- The database is one SQLAlchemy URL, `ACCOUNTABLE_DATABASE_URL`, default `sqlite:///data/accountable.db`. The database files stay out of git.
- No raw SQL, except the SQLite foreign-key `PRAGMA`, which is a connection setting and is approved.

Other settings: `ACCOUNTABLE_PORT` (backend port), `ACCOUNTABLE_SEED=0` (don't fill a new database) and `ACCOUNTABLE_FIXED_NOW` (tests only).

### API

JSON under `/api`. A failed check returns 422 with `{"errors": {"field": "message"}}`. A missing record returns 404 and a blocked action 409, both with `{"message": "..."}`.

| Method and path | Purpose |
|---|---|
| `GET /health` | Says the backend and database are up |
| `GET`, `POST /organizations` | List with contact and deal counts, create |
| `GET`, `PATCH`, `DELETE /organizations/{id}` | One organization with its contacts and deals, edit, delete |
| `GET`, `POST /contacts` | List with organization name, create |
| `GET`, `PATCH`, `DELETE /contacts/{id}` | One contact with organization and deals, edit, delete |
| `GET`, `POST /deals` | List ordered by stage then position, create |
| `GET`, `PATCH`, `DELETE /deals/{id}` | One deal, edit, delete |
| `GET /{organizations, contacts or deals}/{id}/delete-impact` | Counts of what a delete will remove or clear |
| `POST /deals/{id}/move` | `stage` and `index` |
| `GET /activities?contact_id=` or `?deal_id=` | A timeline |
| `POST /activities`, `PATCH`, `DELETE /activities/{id}` | Log, edit (including `done`), delete. Stage-change entries are refused with 409 |
| `GET /dashboard` | Every dashboard figure, series and list |

### Frontend

- One cached list per record type, shared by the tables, the pipeline and the forms. After any change, every query is refetched.
- Each feature folder holds its own pages, form rules and data hooks. `api/`, `components/` and `utils/` hold what features share.
- API types are generated from the backend (`npm run api:types`) and checked in, and `npm test` fails if they're out of date.
- Stage names, order and usual probabilities come from `shared/stages.json`.
- Whether a deal is late is worked out in the browser only.
- Searching and sorting happen in the browser, which suits tens of records.
- The dark mode choice is kept in the browser's local storage. The backend and database know nothing of it.

### Testing

Tests use their own database, so your data is never touched.

| Layer | What it covers |
|---|---|
| pytest | Validation, ordering and revenue rules, migrations, stage changes and moves, delete rules, dashboard figures, sample data |
| Vitest | Formatters, late check, board totals, forms, screens and shared components |
| API types check | The checked-in frontend types match the backend |
| Playwright (Chrome) | The main journeys through the real app, failing on any browser console error, plus the screen images (X1) and that the dark mode switch works and is remembered after a reload |

Passing tests isn't enough on its own: a person also uses the app in Chrome and looks at each screen.

## Not part of the product

Sign-in, user accounts or several users; a record of who did what; access from other computers; following the device's dark mode setting; phone layouts; AI features; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard; tags or custom fields; changing the pipeline stages; importing or exporting data.
