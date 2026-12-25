# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section. The toggle is a labeled switch at the bottom of the sidebar, under the five sections.

## Constraints

- Light mode stays the default, and the app remembers the choice in the browser, with no backend or database change. A different browser, or cleared browser data, starts in light mode.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- Text in dark mode meets the same contrast rules as spec.md. The only exceptions are the ones on brand-colored fills (white on Cerulean and Raspberry), which stay as they are. All other dark-mode text, including links and red warning text, reaches at least 4.5 to 1, using lighter shades where needed.
- Charts, dialogs and messages follow the mode too.
- In dark mode only, the Lost stage chip is slate grey (`#4A6672`) with white text, because Midnight would barely show on a black panel. Light mode keeps Midnight.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
