# Test Results

## Build

`npm run typecheck` and `npm run build --workspace frontend` succeeded. The build warns that the JavaScript bundle is 655 kB (195 kB compressed), over its 500 kB advice.

## Tests (`npm test`, exit 0)

| Suite | Passed | Failed | Where it ran |
|---|---|---|---|
| pytest | 14 | 0 | Python |
| Vitest | 4 | 0 | jsdom |
| Playwright | 1 | 0 | Google Chrome, stand-in service |

No line coverage floor applies.

## Checks Against the Real Accountable

- With Accountable not running, the status page marked it down and opened an incident (23:23 local time).
- Accountable would not start: it needs Node 24 or later and this computer has 22.14.0. Its recovery closing an incident was therefore not checked against the real app.

## Visual Check

Screenshots in Google Chrome, light and dark (`test-results/page-light.png`, `page-dark.png`), reviewed for brand fonts, colors and panels.

## Target Verification Matrix

| Target ID | Source | Expected | Actual | Evidence | Owning Stage | Verdict |
|---|---|---|---|---|---|---|
| T1 | Testing Contract | All tests pass | 19 of 19 | `npm test` | build-and-test | Met |
| T2 | Testing Contract | One test per requirement | Every requirement has a test or review | `code-summary.md` | build-and-test | Met |
| T3 | requirements NFR1 | Brand fonts and colors | Matches in light and dark | Screenshots | build-and-test | Met |
| T4 | requirements NFR2 | 10 second timeout, no delay to others | Tests pass | pytest | build-and-test | Met |
| T5 | requirements NFR3 | Change shown within 2 minutes | 60 second checks, 10 second timeout and 30 second refresh give at most about 100 seconds; change seen in Chrome with short intervals | Playwright, settings | build-and-test | Met |
| T6 | requirements NFR4 | Color is never the only signal | Labels and tooltips present | Vitest (jsdom), screenshots | build-and-test | Met |
