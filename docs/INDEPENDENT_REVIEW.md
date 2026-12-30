# Independent review: `multi-user` against `main`

- **Commit reviewed:** `c7f86acd6cec354a0a9d1ed0076a5f8274dd390b` (merge base `ef7942715ae7d6a62f6977721d6517bddd087f80`)
- **Date:** 2026-12-30
- **Reviewer:** a Claude subagent with fresh context
- **Policy:** `docs/REVIEW.md`. Style skipped.

## Verdict: Blocked

Three Important findings and six open questions.

## Important

### 1. A failed token refresh deletes the person's session

- **Location:** `frontend/src/features/auth/signInClients.ts:29`, with `frontend/src/api/client.ts:19` and `:38`, and `frontend/src/features/auth/AuthGate.tsx:35-48`
- **Problem:** `token()` ignores the error from `getSession()`. When the access token has expired and the refresh fails for a temporary reason, it returns `null`. The request goes out with no token, the backend answers 401, and `signOut()` runs, which removes the stored session.
- **Evidence:** reproduced with the installed `@supabase/auth-js` 2.121.0, in-memory storage, an expired session and a stubbed Supabase answering 503. `getSession()` returned no session with `AuthRetryableFetchError` while the session was still stored. After `signOut({ scope: 'local' })` it was gone. The 401 for a request with no token is what the backend does by design. The whole chain was not run in a browser.
- **Impact:** if Supabase is unreachable or failing while the Accountable backend is reachable, people are signed out and must type their password again, even after Supabase recovers. This breaks U3, and defeats the intent of the backend's 503 ("Not a 401, which would sign the person out for a problem that is not theirs").
- **Why `npm run check` passes:** no test has an expired session with a failing refresh.
- **Suggested fix:** when `getSession()` returns a retryable error, have `token()` raise a "could not reach the sign-in service" `ApiError`, so no unauthenticated request is sent. At start-up, show the retry screen rather than the sign-in form. Add a test.

### 2. On Windows, an unauthenticated address makes the built app open a network share

- **Location:** `backend/app/built_app.py:20-21`
- **Problem:** `(root / address).resolve()` runs before the `is_relative_to(root)` check. An address that decodes to `\\host\share\x` replaces `root` with a UNC path, which is then resolved.
- **Evidence:** reproduced with `TestClient` and the real route and Host check. Both `/%5C%5Cattacker.invalid%5Cshare%5Cx` and `/%2F%2Fattacker.invalid/share/x` reached `resolve()` with `\\attacker.invalid\share\x`. The script intercepted the call, so no SMB traffic was sent or observed. Contacting the host, and offering it the Windows user's credentials, is standard Windows behavior for resolving a UNC path.
- **Impact:** with `npm start` on a Windows computer, any local program, or a web page the browser lets call `127.0.0.1`, can make the server connect to a host of its choosing without signing in. Chrome's local network protections may block the web page route; not checked. Render runs Linux and isn't affected.
- **Suggested fix:** reject an address that is absolute or holds a backslash before joining it, or check containment on a path normalized without touching the file system. Starlette's `StaticFiles` for the built files is another route. Add a test with these two addresses. The same lines answer 500 to `/%00`.

### 3. Nothing tests that moves take turns

- **Location:** `backend/app/repositories/deals.py:90-94`, called from `backend/app/services/pipeline.py:59` and `:86` and `backend/app/services/deals.py:49`
- **Problem:** the row lock that keeps two people's moves from corrupting card order is new behavior with no test.
- **Evidence:** with `DealRepository.lock_all` replaced by a no-op from a plugin outside the repository, all 196 backend tests still passed. No test or end-to-end file mentions `lock_all` or `FOR UPDATE`. Nothing in `npm test` runs Postgres.
- **Impact:** removing or reordering the lock would go unnoticed, and columns could end up with duplicate or missing positions in the shared database. No fault was found in the current locking of moves.
- **Suggested fix:** a test that needs no server, such as recording the statements and checking that the Postgres form of the first one in `move_deal`, `update_deal` with a stage and `create_deal` locks before the column is read.

## Questions

1. **Are the Supabase dashboard settings in place?** U1 and U10 need sign-ups, anonymous sign-ins and the Data API turned off. The backend accepts any non-anonymous user of the project, and `/api/config` hands out the publishable key, so with sign-ups on, a stranger could create an account and see and change everything. `docs/STATUS.md` records only the row-level security check. Please confirm all three, and that a request to `/rest/v1/` with the publishable key returns no data (plan.md, "By hand", 3). If any is wrong, this is Important.
2. **Is it acceptable that people can rename themselves?** The name comes from `user_metadata` (`backend/app/auth/tokens.py:32-38`, `:65`), which a signed-in Supabase user can change through the Auth API. Someone could show as a teammate in "Added by", including on records they added earlier. U8 says the name is the one set in the dashboard. Also, `users.name` is `String(200)` (`0002_users.py:29`), which Postgres enforces and SQLite doesn't, so a longer name should make every request from that person fail with 500. Not run against Postgres. Truncating the name would settle that part.
3. **What should other open tabs do on sign-out?** Nothing listens for auth or storage changes. From the code, a second tab keeps showing cached records until it makes a request (U4 says sign-out clears them). If someone else then signs in in the first tab, the second tab still shows the previous name while its requests, and "Added by", use the new person. Not run.
4. **May a partial edit undo a move?** `update_deal` (`pipeline.py:78-92`) takes the lock only when `stage` is sent. In a script on SQLite, a name-only edit read the deal, a move to Won committed, then the edit saved: the deal ended as `won`, probability 45 and close date 2027-03-01, against D3 and D7. The app's form always sends `stage`, so only a direct API call can do this. Taking the lock for every deal edit would close it.
5. **Is the one-second limit waived?** X2 and the intent ask for every unit test to run in under a second. `docs/STATUS.md` says some backend tests take longer during a full check, and one setup took 1.11 s in this review's backend run. The plan says you decide.
6. **Will Render's health check pass the Host check?** The app accepts only `RENDER_EXTERNAL_HOSTNAME`, `127.0.0.1` and `localhost`. This relies on the health check sending one of them, which can't be verified before the first deploy. Watch for 400 on `/api/health`.

## Nits

- `README.md` still says the app "needs no internet connection once it is installed", says nothing about signing in or `npm start`, and gives port 5273 for the end-to-end tests.
- `docs/specs/design.md:73` says a move locks the cards in the columns it renumbers. The code locks every deal.
- `backend/app/auth/tokens.py:71`: `cache_keys=True` adds a per-key cache with no expiry (confirmed in PyJWT 2.15.1), so a key revoked in Supabase goes on being accepted until a restart or until 16 newer keys push it out. Dropping the option leaves the 5-minute key set cache.

## Follow-ups

- `backend/app/main.py:112-117`: if the first seeding fails or is interrupted after the migrations, the database is no longer "new" and is never filled (R3). The logic predates this change; a remote database makes an interruption more likely.
- `jsdom` went from 27 to 26 to speed up the tests, bringing a high-severity `parse5` advisory in test-only code. It is recorded in `docs/STATUS.md`.
- Supabase reports leaked password protection is off (from `docs/STATUS.md`).

## Passes

| Pass | Result |
|---|---|
| Bugs | Findings 1 and 2; questions 2, 3, 4 and 6 |
| Security | Finding 2; questions 1 and 2. Token checking pins ES256, requires `exp`, `iss`, `aud` and `sub`, and refuses anonymous tokens. The test sign-in needs the flag, SQLite and `127.0.0.1` together, and `npm start` removes the flag. No secret found in the files read |
| Matches the spec and plan.md | Findings 1 (U3) and 2; questions 1, 2 and 5. The split of the spec into `docs/specs/` keeps the earlier requirements |
| Undescribed code | Nothing Important. The table padding, dashboard sizes and dropdown redraws are fixes to existing screens |
| Standards | No broken MUST rule found |
| Tests | Finding 3; finding 1's path is also untested. No test was found removed or weakened without a reason. The removed switch tests went with the switch |

Also checked: upgrading a populated SQLite database from `0001` to `0002` and back kept the rows, check constraints, delete rules and default. `render.yaml` sets the region (`frankfurt`), keeps the three settings out of the file and never sets the test sign-in; its `UV_VERSION` matches the local uv, which reads `uv.lock`, and `package-lock.json` lists the Linux binaries for Rolldown, Tailwind and Lightning CSS.

## Files read

- **Policy and documents:** `AGENTS.md`, `docs/REVIEW.md`, `docs/STANDARDS.md`, `docs/spec.md`, every file in `docs/specs/`, `docs/changes/multi-user/`, the spec on `main`, and the diffs of `STATUS.md`, `TECH_STACK.md`, `testing-guide.md`, `IMPROVE.md`, `.claude/agents/`
- **Sign-in:** `backend/app/auth/`, `routers/config.py`, `me.py`, `test_sign_in.py`, `main.py`, `config.py`; `frontend/src/features/auth/` and `api/client.ts`, `session.ts`, `queryClient.ts`, `routes.tsx`, `App.tsx`, `main.tsx`; the relevant parts of `auth-js` and PyJWT
- **Database, who added, moves, seeding:** `db/` (engine, migrate, tables, `env.py`, both migrations), `domain/entities.py`, the changed repositories, services, routers and schemas, `seed/`
- **Screens:** search, user menu, theme, `index.html`, top bar, shell, timeline, `AddedBy`, and the diffs of the detail pages, lists, forms and dashboard
- **Deployment:** `built_app.py`, `__main__.py`, `openapi.py`, `render.yaml`, `scripts/start.mjs`, `dev.mjs`, `package.json`, `frontend/package.json`, `pyproject.toml`, `vite.config.ts`
- **Tests:** the new backend tests and `conftest.py`, the changed backend tests, the new frontend tests, the speed-up commit's frontend diff, and the changes in `e2e/`

## Not verified

- Ran only the backend tests (with the lock disabled, as above) and throwaway scripts in the system temp directory. Did not run `npm run check`, the frontend or end-to-end tests, the type checks, linters, gitleaks or coverage, or the app in a browser.
- Did not read `.env`, connect to Supabase or any live database, or run `npm run seed` or `npm start`. Nothing was checked on Postgres.
- Did not look at the reference images or screenshots, and only spot-checked `uv.lock` and `package-lock.json`. No dependency audit.
- Not deployed. Whether Render offers the Node, uv and Python versions in `render.yaml`, and the first build there, are unchecked.
