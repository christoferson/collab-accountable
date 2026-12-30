# Intent: going-cold radar

## Problem

A deal can sit for weeks with nobody talking to the customer, and nothing shows it until it's late. The team can't tell which quiet deal is worth a call first.

## Proposed outcome

A "Going cold" panel on the Insights screen lists open deals with no recent activity, the largest expected revenue first. Each row shows the deal, organization, stage, days since the last activity and expected revenue, and links to the deal, where the call or email is logged.

## Constraints

- Only open deals are listed.
- A deal is going cold when it has had no activity for 21 days or more.
- A deal's activities are the notes, calls, emails and stage changes on its own timeline.
- A deal with no activity is counted from the day it was added.
- A deal with a follow-up planned is still listed.
- The backend works out every figure.
- Everyone who is signed in can see it.
- It works in light and dark mode, at 1280 px and up.
- No database changes and no new dependencies.

## Not in this change

- Email or other reminders.
- Choosing the number of days.
- Activities logged only on the contact.
- Roles.

## Success criteria

1. `npm run check` passes.
2. An open deal with no activity for 21 days or more is listed, and one with activity 20 days ago is not.
3. Logging a call on a listed deal removes it from the list.
4. Won and Lost deals are never listed.
5. When nothing is going cold, the panel says so.
