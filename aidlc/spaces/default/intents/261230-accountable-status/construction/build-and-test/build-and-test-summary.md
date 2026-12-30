# Build and Test Summary

## Status

Build succeeds and all 19 tests pass: 14 pytest, 4 Vitest (jsdom), 1 Playwright (Google Chrome).

## Test Types

Unit tests and one end-to-end test. The strategy is Minimal, so there are no separate integration, performance or security instructions.

## Coverage Expectations

One test per requirement; no line coverage floor.

## Target Verification Matrix

See `test-results.md`. All six targets are Met.

## Readiness

Ready to run locally. Deployment is out of scope.

## Known Limitations

- The success measure is only half checked against the real Accountable: an incident opened while it was down, but it needs Node 24 to start, so closing on recovery was checked only with a stand-in service.
- No linter or formatter is configured.
- The JavaScript bundle is over the build tool's 500 kB advice.
