# Accountable: Week 1 Days 4 and 5, plus two features of my own

A sales CRM for a team, built with Claude Code. Day 4 added a harness and dark mode, Day 5 added sign-in and a deploy to Render, and after that I added an Insights screen that is not part of the course.

## My own features

Both are on the Insights screen.

- **Revenue forecast by month:** expected revenue (value times probability) from open deals, by close month, with late deals shown apart and the deals behind each figure.
- **Going-cold radar:** open deals with no activity for 21 days or more, the largest expected revenue at risk first. Logging a call on a deal takes it off the list.

Neither needed a new table or a new package. Each has its own `intent.md` and `plan.md`: [forecast](https://github.com/christoferson/collab-accountable/tree/build/docs/changes/sales-insights), [going cold](https://github.com/christoferson/collab-accountable/tree/build/docs/changes/going-cold-radar).

<img src="screenshots/insights.png" alt="Insights: revenue forecast and going-cold list">

## Day 5: sign-in, search and deploy

<table>
  <tr>
    <th align="left">Sign in</th>
    <th align="left">Search everything</th>
    <th align="left">User menu</th>
  </tr>
  <tr>
    <td valign="top" width="50%"><img src="screenshots/sign-in.png" alt="Sign-in screen"></td>
    <td valign="top"><img src="screenshots/search.png" alt="Search results" width="260"></td>
    <td valign="top"><img src="screenshots/menu.png" alt="User menu" width="200"></td>
  </tr>
</table>

<table>
  <tr>
    <th width="50%" align="left">Dashboard</th>
    <th width="50%" align="left">Pipeline</th>
  </tr>
  <tr>
    <td valign="top"><img src="screenshots/dashboard.png" alt="Dashboard"></td>
    <td valign="top"><img src="screenshots/pipeline.png" alt="Pipeline board"></td>
  </tr>
</table>

## Day 4: harness and dark mode

One command, `npm run check`, runs formatting, lint, type checks, a secret scan and all the tests. Hooks run a quicker version while the agent works. The dark mode picture is from Day 4, before search and the user menu.

<img src="screenshots/dashboard-dark.png" alt="Dashboard in dark mode" width="600">

## Where the code is

| Branch | What it holds |
|---|---|
| [`week1-day5-end`](https://github.com/christoferson/collab-accountable/tree/week1-day5-end) | The app at the end of Week 1 |
| [`week1-day5-end-w-extras`](https://github.com/christoferson/collab-accountable/tree/week1-day5-end-w-extras) | The same, plus the Insights screen |
| [`build`](https://github.com/christoferson/collab-accountable/tree/build) | The latest version, which Render deploys |

To run it, check out a branch and follow its `README.md`. `npm run dev` uses a local database and made-up teammates, so it needs no accounts or keys.

The screenshots show made-up sample data.

[Week 1 Day 3 write-up](../week1-day3/README.md)
