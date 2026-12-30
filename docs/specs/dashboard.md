# Dashboard

## Requirements

| ID | Requirement |
|---|---|
| H1 | Four summary tiles: open pipeline value, expected revenue, revenue won this month (with the number of deals) and overdue follow-ups (with the age of the oldest). |
| H2 | A line chart of revenue won per month for the last 6 months. |
| H3 | A bar chart of deals won per month for the last 6 months. |
| H4 | A funnel of the pipeline by stage, showing value at each stage. |
| H5 | A list of follow-ups not marked done: overdue first, then those due in the next 14 days. Each links to its deal or contact and can be marked done in place. |
| H6 | A list of the 10 most recent activities, including stage changes, across all records, each linking to its deal or contact. |
| H7 | Every figure is calculated from the stored data by the backend. Marking a deal Won or adding a follow-up changes the figures the next time the dashboard loads. |

How the figures are worked out:

- **Open pipeline value**: sum of `value` for deals not Won or Lost.
- **Expected revenue**: for the same deals, add up `value × probability` as whole numbers, divide the total by 100 and round half up, once, at the end. The board uses the same rule, and both sides are tested against `shared/expected-revenue-cases.json`.
- **Revenue won this month**: sum of `value` for Won deals with a close date in the current month.
- **Overdue follow-ups**: count of activities with a follow-up date before today and not done.
- **Revenue and deals won by month**: the last 6 calendar months including this one, by the close date of Won deals, with zero for months with none.
- **Funnel**: for each of New, Qualified, Proposal, Negotiation and Won, the value of deals at that stage or a later one, leaving out Lost. No stage history is kept, so it is a view of the current pipeline and not a conversion history.

## Screen

**Dashboard.** The date at the top right, then a 12-column grid: four tiles; the revenue line chart (7 columns) and deals bar chart (5); the funnel (7) and follow-ups (5); recent activity (12), in two columns with how long ago each happened. Chart marks are solid brand colors (revenue Cerulean with a flat tint under the line, deals won Sea Green with the number above each bar). Hovering a mark shows the exact figure. Each chart also has a hidden table of its figures for screen readers. The funnel is centered bars whose width shows the value.

| ID | Requirement |
|---|---|
| B3 | The dashboard tiles each have a colored icon. The funnel rows sit close together with a stage chip on the left. The follow-ups panel scrolls inside itself after 420 px, and each item shows a pill ("9 days overdue", "Due today", "Tomorrow", a date). |
