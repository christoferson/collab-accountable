# Look and feel

## Requirements

| ID | Requirement |
|---|---|
| L1 | Fonts, colors, surfaces and tone follow the brand guidelines, which take priority over any other design guidance. |
| L2 | Light mode and dark mode, chosen as Light, Dark or System. Designed for 1280 px wide and up. Nothing is built for phones. |
| L3 | Every screen has a loading state, an empty state and an error state with a way to try again. |
| L4 | The theme is chosen in the initials menu: Light, Dark or System. It applies to every page at once. |
| L5 | Light is the default. System follows the device's light or dark setting, and changes with it while the app is open. |
| L6 | The choice is remembered in the browser, not in the database, and survives a reload, a restart and signing out. The sign-in screen follows it. A saved Dark choice, or System on a dark device, applies from the first paint, with no flash of light. A different browser, a different address (such as `localhost` or another port) or cleared browser data starts in light mode. |
| L7 | Every screen follows the mode, including charts, tooltips, dialogs, messages, loading, empty and error states, scrollbars and the browser's own date pickers and dropdowns. |

Every screen should be sharp, modern and professional, and the dashboard visually stunning. The product owner judges this by looking at it in the browser.

## Brand applied

**Fonts.** Instrument Sans for headings and body. JetBrains Mono for money, counts, percentages, dates in tables and IDs. Instrument Serif only for the tagline. All are installed as npm packages.

**Surfaces.** Sidebar, panels, cards, dialogs, menus and the search results have rounded corners, no outlines and a very soft shadow. No single-edge borders. Table rows are separated by spacing and a faint tint on hover.

| | Light mode | Dark mode |
|---|---|---|
| Page | `#F0F4F5` | `#04232E` |
| Sidebar, panels, cards, dialogs | White | Black |
| Text | Midnight `#073B4C` | Sea Mist `#CDD8DB` |
| Secondary text | A lighter tint of Midnight | A dimmer shade of Sea Mist |

All colors are defined in one place, as tokens with a value for each mode. Screens use the tokens and don't override colors for dark mode one by one. Brand-colored fills and the text on them are the same in both modes, except the Lost stage chip.

| Use | Color |
|---|---|
| Primary button, active navigation item | Sea Green fill, Midnight text |
| Secondary button | The panel color, with a Sea Mist fill on hover in light mode and a dark tint in dark mode |
| Links and information | Cerulean |
| Late, overdue, delete, errors | Raspberry |
| Success, done | Sea Green, darkened in light mode where it colors small text |

| Stage | Chip, used the same way in the funnel and pipeline |
|---|---|
| New | Sea Mist, Midnight text |
| Qualified | Cerulean, white text |
| Proposal | Marigold, Midnight text |
| Negotiation | Coral, Midnight text |
| Won | Sea Green, Midnight text |
| Lost | Midnight, white text. In dark mode, slate grey `#4A6672`, white text |

The stage colors break the brand's usual order so that Raspberry keeps one meaning. Contact status chips use Sea Mist (lead), Cerulean (qualified) and Sea Green (customer).

White text on Cerulean (3.96 to 1) and Raspberry (3.62 to 1) is under the usual 4.5 to 1 contrast target. The product owner chose to keep the brand colors, in both modes. These fills are the only exceptions: all other text in dark mode, including links and red warning text, reaches at least 4.5 to 1, using lighter shades of the brand colors where needed.

**Money.** Always shown with its currency, in full (`$48,000 USD`). Chart axes use a short form (`$48k`) with "USD" labeled beside the chart.

**Dates.** Such as "15 Jun 2026", with the time on timelines.

**Tone.** Plain business English, short labels, no exclamation marks. Error text says what went wrong and what to do.
