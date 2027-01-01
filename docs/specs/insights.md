# Insights

## Requirements

| ID | Requirement |
|---|---|
| I1 | An Insights screen at `/insights`, the last link in the sidebar, forecasts revenue from open deals. Everyone who is signed in can see it. |
| I2 | Each open deal is placed by its close date: **Late** if before today, else in one of the next six calendar months starting with this one, else **Later**. |
| I3 | A bar chart shows the expected revenue of each of the six months, with zero for a month with no deals. |
| I4 | Three tiles show the expected revenue of the six months together, of Late deals and of Later deals, and a fourth shows the total. The first three add up to the total, which is the dashboard's expected revenue. |
| I5 | A table lists the deals behind each figure, grouped under Late, each month and Later, with name, organization, stage, close date, value and probability. A group with no deals is left out. Each deal links to its page. |
| I6 | Every figure is calculated by the backend. |
| I7 | Deals in a group are listed by close date, then by name. The chart shows a short amount above each bar (`$0` for an empty month), the exact amount on hover, and a hidden table of its figures for screen readers. |
| I8 | The four tiles sit two by two, and in one row from 1600 px wide, so that no amount spills out of its tile. |
| I9 | A "Going cold" panel, between the chart and the forecast's deals, lists open deals with no activity for the number of days set in Company settings or more, 21 to start (N4, N8). |
| I10 | A deal's activities are the notes, calls, emails and stage changes on its own timeline. Activities logged on a contact don't count, and nor do ones dated on a later day. A deal with none is counted from the day it was added. A planned follow-up doesn't keep a deal off the list. |
| I11 | Each row shows the deal, organization, stage, days since the last activity and expected revenue, and links to the deal. The largest expected revenue comes first, then the longest quiet, then the name. |
| I12 | When nothing is going cold, the panel says so. |

Expected revenue is worked out as in [dashboard.md](dashboard.md). So that the parts add up, each part is the rounded total of the parts up to and including it, less the rounded total of those before it, taken in the order Late, the months, Later. A part can therefore differ by 1 USD from rounding it alone.
