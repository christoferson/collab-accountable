# Accountable: Week 1 Days 4 and 5

A sales CRM for a team, built with Claude Code. This page shows what I built on Days 4 and 5 of the course, and two features of my own that I added on Day 5.

## Day 4: harness and dark mode

One command, `npm run check`, runs formatting, lint, type checks, a secret scan and all the tests. Hooks run a quicker version while the agent works. The dark mode picture is from Day 4, before search and the user menu.

<img src="screenshots/dashboard-dark.png" alt="Dashboard in dark mode" width="600">

## Day 5

### From the course

- **Subagents:** `reviewer` reviews a branch or commit, and `ui-check` checks the running app in the browser.
- **Team app:** sign-in, a record of who added and last changed each entry, a search box and a user menu with themes.
- **Deploy:** the app runs on Render, with Supabase for sign-in and the database.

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

### Original features I added

Both are on a new Insights screen. Neither is part of the course, and neither needed a new table or a new package.

**1. Revenue forecast by month.** When is the money in the pipeline likely to arrive?

- Expected revenue (value times probability) of open deals for each of the next six months, as a bar chart.
- Deals past their close date are shown apart as Late, and deals further out as Later.
- A table lists the deals behind each figure.

**2. Going-cold radar.** Which deals is nobody working on?

- Lists open deals with no note, call, email or stage change for 21 days or more.
- The largest expected revenue at risk comes first.
- Logging a call on a deal takes it off the list.

<img src="screenshots/insights.png" alt="Insights: revenue forecast and going-cold list">

The intent and plan for each: [forecast](https://github.com/christoferson/collab-accountable/tree/build/docs/changes/sales-insights), [going cold](https://github.com/christoferson/collab-accountable/tree/build/docs/changes/going-cold-radar).

## Code

| Branch | What it holds |
|---|---|
| [`week1-day3-end`](https://github.com/christoferson/collab-accountable/tree/week1-day3-end) | Day 3: the MVP |
| [`week1-day4-end`](https://github.com/christoferson/collab-accountable/tree/week1-day4-end) | Day 4: the harness and dark mode |
| [`week1-day5-end`](https://github.com/christoferson/collab-accountable/tree/week1-day5-end) | Day 5: subagents, team app and deploy |
| [`week1-day5-end-w-extras`](https://github.com/christoferson/collab-accountable/tree/week1-day5-end-w-extras) | The same, plus the Insights screen |
| [`build`](https://github.com/christoferson/collab-accountable/tree/build) | The latest version, which Render deploys |

To run it, check out a branch and follow its `README.md`. `npm run dev` uses a local database, so it needs no accounts or keys.

The screenshots show made-up sample data.

[Week 1 Day 3 write-up](../week1-day3/README.md)
