# Requirements: Accountable Status

## Intent Analysis

The team that runs the Accountable apps wants to see at a glance whether each service is working, how fast it has been and what has gone wrong. This version is a local proof of concept watching one service, Accountable.

## Functional Requirements

### FR1 Checking
- FR1.1 The backend checks each configured service every 60 seconds while it is running.
- FR1.2 Accountable has two addresses: its page, `http://localhost:5173`, and its API, `http://localhost:8765/api/meta`. A check succeeds only when both answer. A 401 from the API counts as answering.
- FR1.3 Each check records its time, whether each address answered and each response time in milliseconds.
- FR1.4 Adding a service means adding it to configuration, with no change to the page's code.

### FR2 Incidents
- FR2.1 An incident opens on the first failed check of a service, if none is open for it.
- FR2.2 The open incident closes on the next successful check.
- FR2.3 The page lists incidents newest first, with service, start, end or "ongoing", and duration.

### FR3 Status page
- FR3.1 Each service shows its name and current status.
- FR3.2 Each service shows 90 daily bars, oldest to newest, ending today, colored by that day's uptime.
- FR3.3 Uptime for a day is successful checks divided by checks made. Time with no checks shows as "no data" and does not count against uptime.
- FR3.4 Each service shows a chart of response times over the last 7 days.
- FR3.5 The page picks up new results without a manual reload.

### FR4 Sample history
- FR4.1 A new database is filled with 90 days of sample checks and incidents, with incidents that agree with the daily bars.
- FR4.2 `npm run seed` resets the database to the sample data, after asking.

## Non-Functional Requirements

- NFR1 The page follows the brand skill for fonts, colors and tone.
- NFR2 An address that does not answer within 10 seconds counts as failed, and one slow service does not delay the checks of others.
- NFR3 A change in Accountable's state shows on an open page within 2 minutes.
- NFR4 Status colors are never the only signal: each bar and status also has a text label or tooltip.

## Constraints

- Stack, commands (`npm run dev`, `npm test`, `npm run seed`) and layout as in `docs/TECH_STACK.md`: React and Vite with TypeScript in `frontend/`, FastAPI on Python 3.12 with uv in `backend/`, SQLAlchemy Core with SQLite, popular libraries for charts.
- Page on port 5190, backend on port 8790.
- Tests: Vitest, pytest, and Playwright Test in `e2e/` with the installed Google Chrome. Tests start the app themselves and use their own databases.
- `../accountable` is read only: never copied or changed.
- Servers are started as background tasks and stopped by stopping those tasks.

## Assumptions

- An address answers when it returns any HTTP status below 500 within the time limit. This makes the 401 rule general.
- Bar colors: all checks succeeded is operational, 95% or more is degraded, below 95% is down, no checks is no data.
- The response-time chart shows the page and the API as separate lines.
- A gap with no checks does not by itself open or close an incident.

## Out of Scope

Notifications, sign-in, an admin screen, and deployment beyond the local machine.

## Open Questions

None.
