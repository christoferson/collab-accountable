# Intent: sales insights

## Problem

The dashboard shows the total expected revenue, but not when it's likely to arrive. A team can't see that next month looks thin until it gets there.

## Proposed outcome

A new Insights screen forecasts revenue by month. A chart shows expected revenue for each of the next six months, starting with this one, and a table lists the deals behind each month.

## Constraints

- Only open deals count, placed by their close date.
- Expected revenue is calculated the same way as on the dashboard and pipeline.
- Late deals are shown separately, not added to any month.
- Deals closing after the six months are shown as "Later", so the parts add up to the dashboard's total.
- Everyone who is signed in can see it.
- It works in light and dark mode.
- No database changes and no new dependencies.

## Not in this change

- Roles and admin-only screens. A `role` column (`member` or `admin`) comes with the first screen that needs it.
- Stage conversion, time in stage, win rate and team activity.
- Sales targets, exports or choosing a different period.

## Success criteria

1. `npm run check` passes.
2. Late, the six months and Later add up to the dashboard's expected revenue.
3. Moving a deal to Won removes it from the forecast.
4. A month with no deals shows zero rather than disappearing.
