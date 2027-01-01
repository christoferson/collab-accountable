# Design

## Repository layout

```
package.json     npm scripts; "frontend" is a workspace
pyproject.toml   Python dependencies (uv)
render.yaml      the Render service
shared/          stages.json and expected-revenue-cases.json, read by both sides
scripts/         dev.mjs (npm run dev), start.mjs (npm start) and api-types.mjs
backend/
  app/           main, config, clock, auth, routers, schemas, services, domain,
                 repositories, db (with migrations), seed, copilot (the model, its tools and the loop),
                 importer (reading HubSpot's files, planning and saving)
  tests/         pytest
frontend/src/    api, components, features, utils, styles (Vitest tests beside the code)
e2e/             Playwright tests and baseline images
data/            SQLite files for tests (git-ignored)
docs/
```

## Libraries

| Need | Library |
|---|---|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables, sorting and search | TanStack Table |
| Charts | Recharts |
| Drag and drop | dnd-kit |
| Forms and validation | React Hook Form with Zod |
| Dialogs and menus | Radix UI primitives |
| Styling | Tailwind CSS, with the brand set as design tokens for light and dark |
| Icons | lucide-react |
| Dates | date-fns |
| Fonts | `@fontsource` packages |
| Backend validation | Pydantic |
| Database migrations | Alembic |
| Frontend API types | openapi-typescript |
| Sign-in in the browser | `@supabase/supabase-js` |
| Token checking | PyJWT with `cryptography` |
| Postgres driver | psycopg |
| Calls to OpenRouter, and from the Copilot to the app's own API | httpx2 |
| Formatting in the Copilot's answers | react-markdown |
| Reading Excel workbooks in an import | openpyxl, with defusedxml against hostile XML |
| Receiving uploaded files | python-multipart |

## Data model

All tables use an integer `id`. The data is in Postgres on Supabase; the tests use SQLite. SQLite foreign keys are switched on for every connection, so both databases enforce the delete rules.

- **users**: `auth_id` (the Supabase user's id, unique), `email`, `name`. A row is added from the token on someone's first request. Later requests update only the email, so people can't rename themselves. One row, with no `auth_id`, is "Sample data".
- **organizations**: `name`, `website`, `industry`, `notes`, `created_at`.
- **contacts**: `name`, `email`, `phone`, `job_title`, `status`, `organization_id` (cascade delete), `created_at`.
- **deals**: `name`, `organization_id` (cascade delete), `contact_id` (set to empty on delete), `stage`, `value`, `probability`, `close_date`, `position` (order within the stage, 0 is the top), `created_at`.
- **activities**: `type` (note, call, email, stage_change), `contact_id`, `deal_id` (both cascade delete, exactly one set), `description`, `occurred_at`, `follow_up_date`, `done`.
- **settings**: one row, made by its migration: `company_name` (may be empty), `cold_after_days` (1 to 365, 21 to start), and `updated_by_id` and `updated_at`, both empty until someone saves.

Organizations, contacts, deals and activities also have `created_by_id` and `updated_by_id`, which point at users. They are empty only for rows that existed before sign-in, which show as "Unknown".

Stage, status and type are text columns with a check constraint. Probability and value have range checks. `position` is not unique: a column is renumbered from 0 in one transaction. Foreign keys, `deals (stage, position)` and `activities (follow_up_date, done)` are indexed.

`created_at` and `occurred_at` are stored in UTC, sent as ISO 8601 with a `Z` and shown in local time. `close_date` and `follow_up_date` are plain calendar dates. "Today" for the backend is the local date of the computer it runs on, read from `clock.py`. On Render that is the date in Japan (`TZ`, R8).

## Backend layers

Each layer only calls the ones below it.

| Layer | Holds | Rule |
|---|---|---|
| `routers/`, `schemas/` | Routes, request and response models | No database statements |
| `services/` | One function per use case | Receives the request's connection and builds the repositories it needs. Shared rules sit in helper modules |
| `domain/` | Entities as frozen dataclasses that check their own rules, `Stage` (from `shared/stages.json`), errors, column reordering, expected revenue | Plain Python with no database or web imports |
| `repositories/` | One class per record type, plus dashboard queries | The only code that builds SQLAlchemy Core statements (no ORM). Returns entities, not rows |
| `db/` | Engine, table definitions, migrations | |

`auth/` checks a token's signature against the Supabase project's public keys, and its expiry, issuer and audience, then hands the user to the route. Every router except health and config requires it.

Each request gets one connection and one transaction, committed before the response is sent and rolled back on any error. A stage change, its renumbering and its timeline entry therefore succeed or fail together. On Postgres, creating, moving or editing a deal first locks every deal, so two people changing cards at once take turns. When two people edit the same record, the later save wins.

Validation has three places:

| Where | What it checks |
|---|---|
| `schemas/` | Types, required fields, lengths, ranges, date format, no unknown fields |
| `domain/` | Rules about one record that are always true. For follow-up dates the backend allows one day of slack, because the time is stored in UTC and the date is picked in local time. The form checks the exact local day |
| `services/` | Rules that need the database: linked records exist, the main contact works at the organization, stage-change entries are read-only, a move index is within the column |

Services check for themselves, because the seed script goes through them too. The frontend's checks only answer quickly; the backend is the authority.

There are no facades: the app has one frontend, and the services are already the single way in to the rules.

## Database and migrations

- The schema is defined in `db/tables.py` and created only by Alembic, in batch mode. Every change to the tables is a new migration (`npm run db:revision -- "message"`), so data survives an upgrade.
- On startup the app upgrades to the latest version, and loads the sample data if the database is new. The same migrations run on Postgres and SQLite.
- Before applying a pending migration to an existing SQLite database, the app copies the file to `<name>.bak` (such as `accountable.db.bak`). If a migration fails, the app stops with a plain message naming the backup.
- The database is one SQLAlchemy URL, `DATABASE_URL`. On Supabase it is the session pooler's connection string. Without it, the database is the SQLite file `data/accountable.db`, which `npm run dev` always uses. The tests use their own SQLite files. SQLite files stay out of git.
- On Postgres, a migration turns on row-level security for every table, including Alembic's own, with no policies. The backend connects as the tables' owner, so it isn't affected. A migration that adds a table turns it on for that table too.
- No raw SQL, with two approved exceptions: the SQLite foreign-key `PRAGMA`, which is a connection setting, and `ALTER TABLE ... ENABLE ROW LEVEL SECURITY` in migrations.

Other settings: `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`, `ACCOUNTABLE_PORT` (backend port, else `PORT`, which Render sets), `ACCOUNTABLE_HOST` (default `127.0.0.1`), `ACCOUNTABLE_SERVE_APP=1` (serve the built frontend too, set by `npm start`), `RENDER_EXTERNAL_HOSTNAME` (set by Render, the one other host name accepted), `ACCOUNTABLE_SEED=0` (don't fill a new database), `OPENROUTER_API_KEY` and `OPENROUTER_MODEL` (the Copilot), `ACCOUNTABLE_OPENROUTER_URL` (tests only, X4), and `ACCOUNTABLE_TEST_SIGN_IN` and `ACCOUNTABLE_FIXED_NOW` (tests only). No Supabase secret key or service role key is used.

## API

JSON under `/api`, with the token in the `Authorization` header. A missing or invalid token returns 401. A failed check returns 422 with `{"errors": {"field": "message"}}`. A missing record returns 404 and a blocked action 409, both with `{"message": "..."}`. Records and timeline entries carry the names of who added them and who last changed them.

| Method and path | Purpose |
|---|---|
| `GET /health` | Says the backend and database are up. No sign-in |
| `GET /config` | The Supabase URL and publishable key for the browser. No sign-in |
| `GET /me` | The signed-in person's name, email and initials |
| `POST /test/sign-in` | A token for a made-up person. Exists only with the test sign-in (X3) |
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
| `GET /insights/forecast` | The revenue forecast: the total, Late, six months and Later, each with its deals |
| `GET /insights/going-cold` | Open deals with no activity for the set number of days or more, and that number |
| `GET /settings`, `PUT /settings` | The company settings and who last changed them, save both settings |
| `POST /import/preview` | The uploaded files and any stage choices. Returns what an import would do, and saves nothing |
| `POST /import` | The same files and stage choices. Imports them and returns the counts |
| `GET /copilot` | Whether the Copilot can be used, and if not, why |
| `POST /copilot/messages` | The conversation so far, and the answer to a waiting card if there is one. Returns an answer or a card |

## Import

The two import routes take `multipart/form-data`, the one exception to JSON. The backend keeps no file and no preview: the browser holds the files and sends them again to import.

Reading the files (openpyxl in read-only mode for values only, or Python's `csv`) is kept apart from planning what to add, and both routes plan the same way. Saving goes through the services that the screens use, in the request's one transaction, so the rules are the same.

## Copilot

The backend keeps no conversation. The browser holds it and sends it with each message.

For each message the backend asks the model, runs the tools it asks for and gives it the results, until it answers or wants to change something (K18). A tool is a call to the app's own API, made inside the backend with the person's token, so validation and permissions are the same as on the screens. There is no tool for a delete.

A tool that would change something is not run. It comes back to the browser as a card (K10). "Confirm" sends the same change back, and the backend checks it again and runs it. The browser is trusted no more than before: the person's token can already make any of these changes through the API.

The route that talks to the model holds no database connection or transaction while it waits. Each tool call has its own, like any request.

## Frontend

- One cached list per record type, shared by the tables, the pipeline, the forms and the search. After any change, every query is refetched.
- Each feature folder holds its own pages, form rules and data hooks. `api/`, `components/` and `utils/` hold what features share.
- API types are generated from the backend (`npm run api:types`) and checked in, and `npm test` fails if they're out of date.
- Stage names, order and usual probabilities come from `shared/stages.json`.
- The "Late" labels and late counts are worked out in the browser, from the viewer's date. The forecast's Late group is worked out in the backend, from its own date (R8 on Render), so the two can differ for a viewer in another time zone. The days a deal has been quiet are counted on the backend's calendar too.
- Searching and sorting happen in the browser, which suits tens of records.
- A change by another person shows after a reload, or on opening a page more than 30 seconds after its records were last fetched.
- The Copilot's conversation is held in memory, and cleared on sign-out (K4).
- The theme choice and the sign-in session are kept in the browser's local storage. The backend and database know nothing of the theme.
