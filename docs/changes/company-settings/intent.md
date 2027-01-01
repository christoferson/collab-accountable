# Intent: company settings

## Problem

Every team gets the same app. It doesn't say whose CRM it is, and a deal counts as going cold after 21 days, which is too long for a team with quick sales and too short for one with slow ones.

## Proposed outcome

A "Company settings" page, opened from the initials menu, with two settings:

| Setting | Starts as | Rules | Where it shows |
|---|---|---|---|
| Company name | Empty | Optional, up to 100 characters | Under "Accountable" in the sidebar, when set |
| Days before a deal is going cold | 21 | A whole number from 1 to 365 | The Insights screen's "Going cold" panel, and the Copilot's answers about it |

## Who can change them

Anyone signed in, as with every other record. The settings are shared: a change shows for everyone, and the page says who last changed them and when.

## Constraints

- Nothing changes until the user saves.
- The company name is shown as plain text.
- Until someone saves, the app looks and behaves as it does today.

## Not in this change

- Roles or an admin.
- Currency, stage probabilities, a product list or a logo.
- Settings for one person, such as the theme, which stays in the initials menu.

## Success criteria

1. `npm run check` passes.
2. A saved company name shows in the sidebar for every user.
3. Changing the days changes which deals the "Going cold" panel lists, and the number its text gives.

## Harness changes on this branch

From `docs/IMPROVE.md`: a hook, `.claude/hooks/no-shell-edits.mjs`, stops the shell editing files in place with `sed` or `perl` (G8). `docs/IMPROVE.md` says a broken rule counts as a second time, and has a new Seen once row.
