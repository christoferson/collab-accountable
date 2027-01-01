# Plan: company settings

Builds `docs/specs/settings.md` (N1 to N9) from `intent.md`. It adds one table, so it has a migration. No new packages.

## Files that change

### Backend

| File | Change |
|---|---|
| `backend/app/db/tables.py`, `db/migrations/versions/0003_settings.py` (new) | The `settings` table, its one row, its range checks and, on Postgres, row-level security |
| `backend/app/domain/entities.py` | `CompanySettings`, which checks the name's length and the range of days |
| `backend/app/repositories/settings.py` (new) | Reads and updates the row |
| `backend/app/repositories/reset.py` | Puts the row back to how it starts, for the seed |
| `backend/app/services/settings.py` (new) | Read and save, recording who saved and when |
| `backend/app/schemas/settings.py`, `routers/settings.py` (new), `main.py` | `GET /settings` and `PUT /settings`, with `require_user` |
| `backend/app/services/insights.py`, `routers/insights.py` | The saved days replace `COLD_AFTER_DAYS` |

The Copilot needs no change: it looks up going-cold deals through the same route (N8), and has no tool for settings (N9).

### Frontend

| File | Change |
|---|---|
| `src/api/schema.d.ts` | Regenerated |
| `src/test/mockApi.ts` | Answers `/settings` by default, as every page will now ask for it |
| `src/features/settings/SettingsPage.tsx`, `schema.ts`, `api.ts`, `SettingsPage.test.tsx` (new) | The screen |
| `src/routes.tsx` | `/settings` |
| `src/features/account/UserMenu.tsx`, `UserMenu.test.tsx` | "Company settings" |
| `src/components/Shell.tsx`, `Shell.test.tsx` | The company name under the tagline |
| `src/features/insights/GoingCold.tsx`, `InsightsPage.test.tsx` | "1 day" in both of the panel's texts |

### Tests and documents

| File | Change |
|---|---|
| `backend/tests/test_settings_api.py` (new) | See Proof |
| `backend/tests/test_migrations.py`, `test_seed.py` | The new table, and the seed putting the settings back |
| `e2e/settings.spec.ts` (new), `e2e/screens.spec.ts` | The journey, and the settings screen's image |
| `e2e/baseline/`, `docs/screenshots/` | New `settings.png`, retaken `menu.png` |

## Order of work

Each step starts with its tests, seen to fail.

1. **Table.** `tables.py`, the migration and the seed reset.
2. **API.** Entity, repository, service and the two routes. Then `npm run api:types`.
3. **Going cold.** The Insights service reads the saved days.
4. **Screen.** The page, then the menu item.
5. **Sidebar.** The company name, and "1 day" in the panel.
6. **End to end.** The journey, the screen images, then `npm run check`.

### Decisions this plan adds

- **`PUT /settings` takes both settings**, so a save can't half apply.
- **A null character** is removed from the name, as the import does, because Postgres can't store one.
- **The form is filled when the page loads** and isn't overwritten while someone is typing, even if the settings are fetched again.
- **Until the settings arrive**, and if they can't be fetched, the sidebar shows no company name.

## Risks

| Risk | What we do |
|---|---|
| The migration behaves differently on Postgres, which no test runs | The existing test that writes the Postgres SQL covers the new table's row-level security. Look at the live site straight after the deploy |
| Going back to the old version on Render fails, as it doesn't know the new migration | Fix forward. The change only adds a table, so no existing data is at risk |
| Every page now asks for the settings, which could upset existing tests | The fake API answers by default, and the full suite runs |
| A long name breaks the sidebar | It wraps, even with no spaces. Tested in the browser |
| The seed leaves a name behind, so one end-to-end test changes another | The seed puts the settings back, with a test |
| A sidebar change shifts every reference image | Without a name nothing moves, so only `menu.png` and the new image should differ. Any other difference is a fault |

## Proof

### Backend (pytest)

| Test | Shows |
|---|---|
| A new database gives no name, 21 days and no "last changed" | N4, N5 |
| Saving stores both, with who and when, and a second person's later save wins | N1, N5, N6 |
| The name is trimmed, blank means none, 100 characters pass and 101 are refused, a null character is removed | N3 |
| 1 and 365 pass. 0, 366, 1.5, text, an empty value and a missing field are refused, and nothing changes | N4 |
| A name with HTML is stored exactly as typed | N7 |
| With 10 days saved, a deal quiet for 10 is going cold and one quiet for 9 isn't, and the reply says 10 | N8 |
| The seed puts the settings back | Sample data |
| Both routes refuse a request without a token | U5, by the existing test of every route |

### Frontend (Vitest)

| Test | Shows |
|---|---|
| The page shows the saved values, and who last changed them only once someone has | N2, N5 |
| A bad number is marked beside its box and nothing is sent | N4 |
| "Save" sends both, can't be pressed twice, then says "Settings saved" | N2, N5 |
| A failed save says so and keeps what was typed | N2 |
| The sidebar shows the name when there is one, and nothing extra when there isn't | N7 |
| The going-cold texts say "1 day" | N8 |
| The menu item opens the page | N1 |

### End to end (Playwright)

| Test | Shows |
|---|---|
| Open from the menu, save a name and a number of days, see the name in the sidebar and the changed list on Insights, and both after a reload | N1, N7, N8 |
| A 100-character name with no spaces stays inside the sidebar | N7 |
| The settings screen matches its image, and fits at 1280 px | X1 |
