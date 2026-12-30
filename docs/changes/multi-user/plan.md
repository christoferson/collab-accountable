# Plan: sign-in, search and a user menu

Builds `intent.md` as described in `docs/spec.md` and `docs/specs/`.

## Where things stand

Checked before planning:

- The Supabase project signs tokens with ES256, so the backend can check them with its public key and needs no secret.
- Its `public` schema is empty, and it has one user.
- 61 of the 267 frontend tests take over a second (the slowest 15 s), measured with coverage on. One backend test takes 1.02 s and a few take 0.5 to 1 s.
- Not checked: whether the Data API is off, and whether the migrations run on Postgres.

## Agreed between the parts

So the parts can be built at the same time, they share these and change them only by agreement.

| Route | Answers |
|---|---|
| `GET /api/config` (open) | `{supabase_url, supabase_publishable_key, test_sign_in}` |
| `POST /api/test/sign-in` (test mode only) `{email}` | `{token}` |
| `GET /api/me` | `{name, email, initials}` |
| Organization, contact and deal by id | adds `added_by`, `changed_by` (names) |
| `GET /api/activities` entries | adds `added_by` (name) |
| Any route without a valid token | 401 `{"message": "Sign in to continue."}` |

- The browser sends `Authorization: Bearer <token>`.
- In test mode the made-up people are `dana@example.com` ("Dana Lee") and `sam@example.com` (no name, so the email shows).
- The top bar renders `features/search/GlobalSearch.tsx` and `features/account/UserMenu.tsx`.

## Files that change

Each file belongs to one part. **Groundwork** is done alone and finishes before the others start. Where it creates or speeds up a file that a later part owns, it hands that file over and doesn't touch it again.

### Groundwork

| File | Change |
|---|---|
| existing tests in `backend/tests/` and `frontend/src/**/*.test.*` | Get every test under 1 s |
| `package.json`, `frontend/package.json`, `package-lock.json` | New dependencies; `build` and `start` scripts |
| `pyproject.toml`, `uv.lock` | PyJWT with cryptography, psycopg |
| `frontend/vite.config.ts` | Any test setting the speed work needs |
| `frontend/src/components/Shell.tsx`, `Shell.test.tsx`, `TopBar.tsx` (new) | Top bar with the two slots |
| `features/search/GlobalSearch.tsx`, `features/account/UserMenu.tsx` (new) | Placeholders. Search renders nothing; the menu holds the existing theme switch and "Sign out" |

### Backend

| File | Change |
|---|---|
| `backend/app/config.py`, `__main__.py`, `main.py` | New settings; host and port; sign-in required on every router but health and config; refuse unsafe test mode; in phase 4, serve the built app, allow Render's host name, turn off the API pages |
| `backend/app/auth/` (new) | Check the token; the signed-in user; the test sign-in |
| `routers/config.py`, `me.py`, `test_sign_in.py` (new), other routers, `schemas/` | The routes and fields above |
| `db/tables.py`, `db/migrations/versions/0002_users.py` (new) | `users`; `created_by_id`, `updated_by_id`; on Postgres, row-level security on every table |
| `db/engine.py`, `db/migrate.py`, `db/migrations/env.py` | Accept Supabase's `postgresql://` address through psycopg |
| `domain/entities.py`, `repositories/`, `services/` | A `User`; record who added and changed; lock cards while moving |
| `seed/data.py`, `seed/cli.py`, `repositories/reset.py` | "Sample data" as author; ask for `yes` on Postgres; keep real people |
| `frontend/src/api/schema.d.ts` | Regenerated. Owned here because it comes from the backend |
| `backend/tests/` | New tests; `conftest.py` signs the test client in |

### Frontend: sign-in and who added

| File | Change |
|---|---|
| `features/auth/` (new) | Sign-in page, the signed-in gate, Supabase and test sign-in clients |
| `App.tsx`, `main.tsx`, `routes.tsx` | Put the app behind the gate |
| `api/client.ts`, `api/queryClient.ts` | Send the token; on 401 show sign-in; clear records on sign-out |
| `components/AddedBy.tsx` (new), `components/Timeline.tsx`, the three detail pages | Show who added and last changed |
| `test/mockApi.ts`, `test/recordFixtures.tsx` and the tests for the files above | Match the new fields |

### Search

| File | Change |
|---|---|
| `features/search/GlobalSearch.tsx`, `match.ts` and their tests | The box, the grouped list, keyboard use |

It reads the three lists through the existing `api.ts` hooks without changing them.

### User menu and theme

| File | Change |
|---|---|
| `features/account/UserMenu.tsx` and its test | Initials, name, email, theme, sign out |
| `utils/theme.ts`, `theme.test.ts` | Light, Dark, System, following the device |
| `frontend/index.html` | No flash of light for System on a dark device |
| `components/ThemeSwitch.tsx`, `ThemeSwitch.test.tsx` | Deleted |

### Scripts and deployment

| File | Change |
|---|---|
| `scripts/dev.mjs` | Always the test sign-in and `data/accountable.db`, whatever the environment says |
| `scripts/start.mjs` (new) | Load `.env`, name a missing setting, run the built app |
| `render.yaml` (new) | The Render service, with no values for the three settings |

### End-to-end tests

| File | Change |
|---|---|
| `e2e/` | Run the built app in test mode, sign in, new tests, new reference images |

### Documents and agent setup

| File | Change |
|---|---|
| `.claude/agents/ui-check.md` | Sign in as a made-up teammate, use the theme menu |
| `docs/TECH_STACK.md`, `docs/testing-guide.md`, `docs/STATUS.md` | Bring up to date (`STATUS.md` after asking) |

## Order of work

Each phase ends with `npm run check` passing, a look in the browser, and your commit.

**Phase 1: sign-in and the database**

1. Groundwork: speed up the existing tests and commit that on its own. Then dependencies, scripts and the top bar.
2. Backend: tables and migration, token check, test sign-in, routes, who added what. Commit the new `schema.d.ts` early.
3. At the same time: the sign-in frontend, the scripts, and the end-to-end sign-in.
4. Against Supabase, with your go-ahead: run the migrations and sample data, sign in as your user, then list the tables, confirm row-level security on each and run Supabase's security advisors.

**Phase 2: search**

5. The search box and list, with unit and end-to-end tests.

**Phase 3: user menu**

6. The menu, the three themes, removal of the old switch, tests.

**Phase 4: deployment and the rest**

7. Serve the built app, `render.yaml`, `npm run build` and `npm start`. Run it here against Supabase (criterion 6).
8. Documents, ui-check on every page in both themes, review with the reviewer subagent.
9. You create the Render service and enter the three settings.

## Risks

| Risk | What we do about it |
|---|---|
| The publishable key opens a table | Row-level security on every table, and the Data API off. A test fails if a table is left out; step 4 checks the live database |
| Test sign-in reachable in production | Needs the flag, SQLite and `127.0.0.1` together, or the app refuses to start; tests cover each case; `render.yaml` never sets it |
| Development, tests or ui-check touch Supabase | Only `npm start` reads `.env`; `npm run dev` and the tests set the database and test mode themselves. Proof runs with `.env` present |
| Works on SQLite, fails on Postgres | Nothing in `npm test` runs Postgres. Step 4 runs the migrations, sample data and main actions there by hand |
| Unit tests can't all get under 1 s | Likely the hardest item: 62 to fix. Do it first; no test is removed or weakened. If some can't, you decide before we go on |
| Speed limits that fail on a busy machine | Measure and report slow tests rather than set a 1 s timeout |
| Several first requests add the same person twice | The app waits for `GET /api/me` before loading anything else, and the backend handles the duplicate |
| A token stays valid after someone is removed | Accepted: up to an hour (see `accounts.md`) |
| Anonymous or self-signed-up accounts | Both off in Supabase; the backend also refuses anonymous tokens |
| Render runs on UTC | "Late" and "overdue" can differ by a day near midnight. Accepted unless you want a time zone setting |
| Migration runs against real data on deploy | It only adds a table and empty columns |
| New reference images hide a mistake | Look at each before committing. The Linux images on the fork need retaking too |
| `.env` hook blocks commands that only mention the file | Use the file editor for documents that name it |

## Proof

### Unit tests

Every unit test, old and new, runs in under a second on this computer. Each new test is seen to fail first.

**Backend (pytest)**

| Test | Covers |
|---|---|
| Every API route refuses with no token, a bad signature, an expired token, the wrong issuer or audience, and an anonymous token | U5 |
| Health and config answer without a token; config holds only the three fields | U5 |
| The author comes from the token; a request naming another author is refused | U6 |
| Name, else email; initials | U8 |
| Create sets both authors; edit, move and mark done change the last one; renumbering and clearing a main contact don't | U9 |
| Stage-change entries are added by the person who moved the deal; sample data says "Sample data" | A5, S1 |
| Migration from the first version keeps existing rows, shown as "Unknown" | Design |
| Seed on Postgres goes on only for `yes`, names the database without its password; SQLite isn't asked | G4 |
| The migration's SQL for Postgres turns on row-level security for every table, and SQLite gets none. Generated without a database | U10 |
| Test mode refuses to start on Postgres or another host; its route is absent when off | X3, R7 |
| `postgresql://` addresses use psycopg | Design |
| Phase 4: built files are served, unknown addresses open the app, other host names are refused, no API pages | R1, R5, R6 |

The token tests make their own key pair, so none needs the network.

**Frontend (Vitest)**

| Test | Covers |
|---|---|
| Signed out, each address shows sign-in; signing in opens the address asked for | U2 |
| Wrong password and unreachable Supabase messages; the button can't be pressed twice | Sign-in screen |
| Requests carry the token; a 401 shows sign-in; sign-out clears the records | U4, U5 |
| Detail pages and timeline entries show who added | O2, C3, D6, A4 |
| Search matches part of a name in any case, in all three groups; "No matches"; arrows, Enter, Escape | F1 to F3 |
| Menu shows name, email and initials; theme choice is remembered; System follows and tracks the device; works by keyboard | L4 to L6 |

### End-to-end tests (Playwright, the built app, test mode)

| Test | Covers |
|---|---|
| Signed out, a deep address shows sign-in; signing in lands there; a reload stays signed in; sign out | U2 to U4 |
| Every API route refuses without a token | Criterion 2 |
| All existing journeys pass after signing in | Criterion 2 |
| A record added by one person, edited by another, shows both | U9, criterion 3 |
| Search finds an organization, a contact and a deal by part of a name, and opens it | Criterion 4 |
| Each theme choice survives a reload; System follows an emulated dark device with no light flash | Criterion 5 |
| Reference images: every screen, the sign-in screen, the menu and the search list | X1 |

### By hand, against Supabase

1. `npm run check` passes with `.env` filled in, and the Supabase tables don't change (criterion 1).
2. `npm run build`, `npm start`: sign in as your user, add and move a record, search, change theme, sign out (criterion 6).
3. Through the Supabase MCP server: every table has row-level security on, and the security advisors report nothing serious. A request to `/rest/v1/` with the publishable key returns no data (U10).
4. ui-check on every page, light and dark.
5. After deploying: the same as 2 at the `onrender.com` address.
