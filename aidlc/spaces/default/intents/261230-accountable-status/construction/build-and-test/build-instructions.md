# Build Instructions

## Prerequisites

Node 22.12 or later, Python 3.12, uv, and Google Chrome for the end-to-end test.

## Commands (from the repo root)

| Purpose | Command |
|---|---|
| Install | `npm install` and `uv sync` (`npm run dev` does both on a first run) |
| Run | `npm run dev` (page on 5190, backend on 8790) |
| Test | `npm test` |
| Type check | `npm run typecheck` |
| Production build | `npm run build --workspace frontend` |
| Reset sample data | `npm run seed` |

## Settings

`STATUS_DB`, `STATUS_INTERVAL_SECONDS`, `STATUS_SERVICES_FILE`, `STATUS_API_PORT` and `STATUS_PAGE_PORT` override the defaults.

## Troubleshooting

Accountable itself needs Node 24 or later; on Node 22 its `npm run dev` stops with a message saying so.
