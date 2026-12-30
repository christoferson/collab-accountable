# Code Summary: Accountable Status

## What was built

| Area | Files |
|---|---|
| Configuration and scripts | `package.json`, `pyproject.toml`, `uv.lock`, `package-lock.json`, `.gitignore` (added entries), `scripts/dev.mjs` |
| Backend | `backend/services.json`, `backend/status_app/` (`config`, `db`, `checker`, `uptime`, `sample`, `seed`, `main`) |
| Frontend | `frontend/` (`src/App.tsx`, `DailyBars.tsx`, `ResponseChart.tsx`, `api.ts`, `format.ts`, `styles.css`, `main.tsx`) |
| Tests | `backend/tests/`, `frontend/src/App.test.tsx`, `e2e/` |

## Key decisions

- One checking loop per service, so a slow service does not delay the others.
- Days are counted in this computer's local time; times are stored as UTC.
- A service shows "No data" when its latest check is older than three intervals (at least 30 seconds).
- The response-time chart shows hourly averages.
- The page reloads results every 30 seconds.
- `npm run dev` closes the backend's input pipe to stop it, because stopping `uv` alone left the server running on Windows.

## Test results

- pytest: 14 passed. Vitest: 4 passed. Playwright: 1 passed.
- Type check and production build succeed. The build warns that the JavaScript bundle is over 500 kB.
- Not run: a check against the real Accountable.

## Traceability

| Requirement | Code | Test |
|---|---|---|
| FR1.1 | `checker.watch`, `config.check_interval` | `test_a_slow_service_does_not_delay_another`, end to end |
| FR1.2 | `checker.check_service` | `test_a_check_needs_both_addresses_and_accepts_a_401` |
| FR1.3 | `db.checks` | `test_a_check_keeps_each_address_result_and_time` |
| FR1.4 | `services.json`, `config.load_services` | `test_adding_a_service_is_a_configuration_change` |
| FR2.1, FR2.2 | `checker.record_result` | `test_first_failure_opens_one_incident_and_next_success_closes_it`, end to end |
| FR2.3 | `main.incident_report`, `App.tsx` | `test_incidents_are_newest_first_and_show_ongoing_ones` |
| FR3.1, FR3.2, FR3.4 | `App.tsx`, `DailyBars.tsx`, `ResponseChart.tsx` | `App.test.tsx`, end to end |
| FR3.3 | `uptime.py` | `test_uptime_is_successful_over_made_and_empty_days_are_no_data` |
| FR3.5, NFR3 | `api.useStatus` | `picks up new results without a reload` |
| FR4.1 | `sample.py`, `main.open_and_seed` | `test_sample_history_covers_90_days_and_incidents_match_the_bars`, `test_a_new_database_is_served_with_sample_history` |
| FR4.2 | `seed.py` | `test_seed_resets_only_after_a_yes` |
| NFR1 | `styles.css` | Reviewed by screenshot (light mode) |
| NFR2 | `checker.py` | `test_an_address_that_does_not_answer_in_time_fails`, `test_a_slow_service_does_not_delay_another` |
| NFR4 | `DailyBars.tsx`, `App.tsx` | `App.test.tsx` |
