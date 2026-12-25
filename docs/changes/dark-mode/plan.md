# Plan: dark mode

Implements `intent.md` and the dark mode parts of `docs/spec.md` (L2, L4 to L7, "Brand applied", Screens). Frontend only: no backend, database or API change, and no new dependencies.

## Approach

- `<html data-theme="dark">` switches the mode. `tokens.css` gives each token its dark value under that selector, with `color-scheme: dark` so scrollbars, date pickers and dropdowns follow.
- Components use tokens only. No Tailwind `dark:` variants and no hex colors in components.
- A token that names a job (text, panel) changes with the mode. A brand color name (`midnight`, `cerulean`) never does.
- The choice is stored in `localStorage`. A few lines of inline script in `index.html` apply it before the first paint.
- The switch is a plain `<button role="switch" aria-checked>`.

### Tokens

Dark values are starting points, to be judged on screen during phase 3.

| Token | Used for | Light | Dark |
|---|---|---|---|
| `page` | Page background | `#F0F4F5` | `#04232E` |
| `panel` (new) | Sidebar, panels, cards, dialogs | White | Black |
| `ink` (new) | Body text | Midnight | Sea Mist |
| `ink-2` | Secondary text | `#4A6672` | A dimmer Sea Mist |
| `column` | Pipeline columns | `#E5ECEE` | A tint lighter than the page |
| `grid` | Chart grid lines | `#E3EAEC` | A dark tint |
| `link` (new) | Link text | Cerulean | Lighter Cerulean |
| `danger-text` (new) | Red text and icons | Raspberry | Lighter Raspberry |
| `green-text` | Success text | `#037A5B` | Lighter Sea Green |
| `hover` (new) | Secondary button and add button hover | Sea Mist | A dark tint |
| `lost` (new) | Lost chip and funnel or bar fill | Midnight | `#4A6672` |
| `tooltip` (new) | Chart tooltip background, white text | Midnight | A tint that stands out on black |
| `backdrop` (new) | Behind dialogs | Midnight | Near black |
| `chart-dot` (new) | Center of line chart dots | White | Black |
| `chart-cursor` (new) | Bar chart hover band | Midnight at 5% | Sea Mist at a low opacity |

## Files that change

| File | Change |
|---|---|
| `frontend/src/styles/tokens.css` | New tokens, dark values, `color-scheme`, body text uses `ink` |
| `frontend/index.html` | Inline script that applies a saved dark choice |
| `frontend/src/utils/theme.ts` (new) | Read, save and apply the choice. Unavailable storage means light |
| `frontend/src/components/ThemeSwitch.tsx` (new) | The labeled "Dark mode" switch |
| `frontend/src/components/Shell.tsx` | Switch at the bottom of the sidebar, panel token |
| `components/`: `Breadcrumbs`, `DataTable`, `DeleteConfirm`, `Panel`, `RecordDialog`, `RowActions`, `StatTiles`, `States`, `Timeline` | Move to tokens |
| `features/dashboard/`: `Charts`, `FollowUps`, `RecentActivity` | Move to tokens. Chart hex constants become CSS variables |
| `features/pipeline/`: `Board`, `BoardCard`, `PipelinePage` | Move to tokens |
| `features/contacts/`: `ContactsPage`, `ContactDetailPage`; `features/deals/DealDetailPage`; `features/organizations/OrganizationDetailPage` | Move to tokens |
| `frontend/src/utils/stageStyle.ts` | Lost uses `bg-lost` |
| `frontend/src/**` tests | New tests listed under Proof |
| `e2e/theme.spec.ts` (new) | New tests listed under Proof |
| `e2e/baseline/*.png` | All 8 updated, because the sidebar gains the switch |
| `docs/changes/dark-mode/*.png` (new) | Dashboard and pipeline in both modes |
| `docs/STATUS.md` | Record the change, once you confirm it is finished |

`docs/spec.md` needs no change unless the work turns out different from what it says.

Where `text-midnight` sits on a brand-colored fill it stays. Where it means "body text" it becomes `text-ink`.

## Order of work

Each phase ends with its tests passing, and stops for your review.

1. **Tokens, light mode only.** Add the new tokens with light values and move every component to them. Nothing should look different: the existing 8 reference images must pass without an update.
2. **Switch and memory.** Add `theme.ts`, the switch and the inline script, with their unit tests. Update the reference images once, and check that the only difference is the switch in the sidebar.
3. **Dark values.** Fill in the dark values, including charts, tooltips, dialogs and states. Add the contrast test. We look at every screen together and adjust the colors.
4. **End to end and screenshots.** Add `e2e/theme.spec.ts`, save the four screenshots, and run `npm run check`.

## Risks

| Risk | How it is handled |
|---|---|
| Moving to tokens changes light mode by accident | Phase 1 is separate and compared against the existing images |
| The images don't show hover, dialogs, tooltips or errors, so a light mode change there goes unnoticed | Keep each light value identical to today's color, and check these by hand in phase 1 |
| Text inherits the Sea Mist body color on a light fill and vanishes (the stage-change icon in timelines is one) | Give every light brand fill an explicit `text-midnight`, and look at each in phase 3 |
| Cerulean links are about 4.2 to 1 on the dark page, under 4.5 (breadcrumbs) | The `link` token is lighter in dark mode, and the contrast test covers it |
| Recharts may not accept CSS variables everywhere | An end-to-end test reads the drawn colors. Fallback: pick the colors in `Charts.tsx` from the current mode |
| A flash of light on load | The inline script runs before the app, and has its own end-to-end test |
| The inline script and `theme.ts` disagree on the storage key | The end-to-end tests go through both |
| Dark mode has no reference images, so later changes can break it unnoticed | Accepted for now. Dark images for dashboard and pipeline can be added if you want them |

## Proof

### Unit tests (Vitest)

| Test | Shows |
|---|---|
| Theme: nothing saved, or an unknown value, gives light | Light is the default |
| Theme: saving dark sets `data-theme` and storage, switching back clears dark | The choice is applied and remembered |
| Theme: storage that throws gives light and no crash | Safe when storage is blocked |
| Switch: has the name "Dark mode" and reports on or off | Screen reader support |
| Switch: click, Space and Enter toggle it | Keyboard support |
| Switch: starts on when dark is saved | It matches the page after a reload |
| Shell: the switch is below the five sections | Placement |
| Stage style: Lost uses the `lost` token | The Lost chip can differ by mode |
| Contrast: every dark text and background pair in `tokens.css` is at least 4.5 to 1 | The contrast rule. White on Cerulean and Raspberry fills is left out |
| Colors: no hex color, `bg-white` or `dark:` variant in components | Colors stay in one place |

### End-to-end tests (Playwright)

| Test | Shows |
|---|---|
| A first visit is light, even when the device prefers dark | L5 |
| Turning the switch on darkens the page, and it stays dark on all five sections and after a reload | Success criterion 2 |
| Turning it off again stays light after a reload | Both directions are remembered |
| A saved dark choice applies with the app's script blocked | No flash of light |
| In dark mode, a dialog, the chart tooltip and the chart grid use dark colors | L7 |
| In dark mode the Lost chip is `#4A6672`, and Midnight in light | The Lost chip rule |
| Existing screen images pass | Light mode looks as before, apart from the switch |

### Checks by hand

- Every screen in dark mode in Chrome, including loading, empty and error states, date pickers, dropdowns, scrollbars and dragging a card.
- Screenshots of the dashboard and pipeline in both modes, saved in `docs/changes/dark-mode/`. They are taken once, not rewritten by each test run.
- `npm run check` passes.
