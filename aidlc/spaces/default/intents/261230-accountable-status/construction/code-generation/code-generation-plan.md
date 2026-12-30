# Code Generation Plan: Accountable Status

## Summary

- Builds: a local status page that checks Accountable every minute, with 90 days of sample history
- Touches: `backend/`, `frontend/`, `e2e/`, `scripts/`, `package.json`, `pyproject.toml`, `uv.lock`
- Tests: about 15 requirement-driven unit tests (pytest and Vitest) and 1 Playwright end-to-end test

## Inputs

- `inception/requirements-analysis/requirements.md`, `docs/TECH_STACK.md`, `.claude/skills/brand/SKILL.md`
- No user stories in this plan; steps map to requirement IDs.
- `../accountable` is read only.

## Data Model

- `checks`: `id` (key), `service_id`, `checked_at`, `ok`, `page_ok`, `page_ms`, `api_ok`, `api_ms` (FR1.3), indexed on `service_id, checked_at`
- `incidents`: `id` (key), `service_id`, `started_at`, `ended_at` empty while ongoing (FR2)
- Services come from a configuration file, not a table (FR1.4)

## Steps

- [x] Step 1: Project structure and configuration: root `package.json` with `dev`, `test`, `seed` scripts and `frontend` workspace, `pyproject.toml`, `uv.lock`, `scripts/`, service configuration with addresses overridable for tests; ports 5190 and 8790; ignore entries for the database and build output only if `.gitignore` lacks them (Constraints, FR1.4)
- [x] Step 2: Set up pytest and Vitest and confirm the commands in `unit-test-instructions.md` run
- [x] Step 3: Database tables and data access for `checks` and `incidents` (FR1.3, FR2)
- [x] Step 4: Tests for data access, then run them
- [x] Step 5: Checker, 60-second scheduler with 10-second timeout, incident open and close, daily uptime, 90-day sample history (FR1, FR2.1, FR2.2, FR3.3, FR4.1, NFR2)
- [x] Step 6: Tests for checking, incidents, uptime and sample history, then run them
- [x] Step 7: JSON API, startup seeding of a new database, `seed` reset that asks first (FR2.3, FR4.2)
- [x] Step 8: API tests, then run them
- [x] Step 9: Status page in React: service status, 90 daily bars with tooltips, 7-day response chart for page and API using a charting library, incident list, automatic refresh, brand fonts and colors in light and dark, `data-testid` attributes (FR3, NFR1, NFR3, NFR4)
- [x] Step 10: Frontend tests, then run them
- [x] Step 11: Playwright end-to-end test in `e2e/` with installed Chrome, its own database and stand-in service, covering an incident opening and closing
- [x] Step 12: Documentation in `code-summary.md` and requirement traceability

## Testing Contract

```json
{
  "version": 1,
  "methodology": "test-after",
  "source": "org",
  "ordering": "implement each applicable testable layer, then write and run that layer's tests.",
  "scope": "poc",
  "test_strategy": "minimal",
  "project_type": "greenfield",
  "applicable_notes": [
    {
      "layer": "org",
      "text": "We treat tests as a first-class deliverable in every Bolt. The specific\nmethodology (TDD, BDD, ATDD, or classic test-after) is affirmed at\npractices-discovery and recorded in `team.md` under this heading with explicit\n`Methodology` and `Ordering` fields; Code Generation resolves those fields\nindependently from coverage, tooling, and scope notes.\n\nWhen no posture has been affirmed, our default per scope is:\n- **Methodology**: test-after\n- **Ordering**: implement each applicable testable layer, then write and run\n  that layer's tests.\n- `mvp`, `enterprise`, `feature`, `infra` add an 80% line-coverage\n  floor and CI execution before merge.\n- `bugfix`, `security-patch` add a targeted regression for the specific\n  bug/vulnerability and require the existing suite to remain green.\n- `express` uses the Minimal strategy: requirement-driven unit tests (one per\n  requirement, with a happy-path floor per component); existing tests remain\n  green.\n- `poc`, `refactor`, `workshop`, `classic` add no extra new-test floor and require the\n  existing suite to remain green.\n\nThe active `Test Strategy` still applies in every scope and determines test\nvolume/types. Scope floors are additive; they never reduce or replace the\nselected strategy.\n\nBuild and Test verifies defined coverage floors and affirmed quality targets;\nthey may not be weakened to make a step pass.\n\nAffirm a stricter posture in `team.md` if the team commits to one."
    }
  ],
  "obligations": {
    "strategy": "minimal",
    "strategy_volume": [
      "One verifiable test per requirement at the narrowest effective level.",
      "At least one happy-path unit test per component.",
      "Unit tests are the default; a bugfix/security scope floor may require an integration or E2E regression when that is the narrowest level that reproduces the defect."
    ],
    "scope_floor": [
      "Keep the existing test suite green.",
      "This scope adds no extra new-test floor beyond the selected test strategy."
    ],
    "combination_rule": "Apply every selected-strategy obligation and every scope-floor obligation; neither replaces the other, and a targeted scope regression may add the narrowest necessary test type beyond the strategy default."
  },
  "plan_profile": {
    "methodology": "test-after",
    "runner_step": "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
    "runner_ready_before_first_test": true,
    "testable_layers": [
      "Data model / database behavior",
      "Repository / data access",
      "Business logic",
      "API / endpoint",
      "Frontend behavior"
    ],
    "steps": [
      "Project structure and production configuration skeleton.",
      "Bootstrap the minimal test runner/configuration and record the exact unit-scoped command.",
      "Data model / database behavior - implement.",
      "Data model / database behavior - write and run its tests after implementation.",
      "Repository / data access - implement.",
      "Repository / data access - write and run its tests after implementation.",
      "Business logic - implement.",
      "Business logic - write and run its tests after implementation.",
      "API / endpoint - implement.",
      "API / endpoint - write and run its tests after implementation.",
      "Frontend behavior - implement.",
      "Frontend behavior - write and run its tests after implementation.",
      "Environment/build configuration.",
      "Documentation and traceability."
    ]
  },
  "input_sha256": "sha256:97bdefa0b0dfb6681c9f98e73e805644f4626c8f85c567117b7e777775aad8b5",
  "contract_sha256": "sha256:5b658c44eb383d5747fa81753fb83939c48af9b94d9994160fbfa50ef3dd5240"
}
```
