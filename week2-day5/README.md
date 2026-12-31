# Accountable: Week 2 Day 5, the Copilot

A panel where you ask about the CRM in plain English and have it make changes, built with Claude Code on top of my Week 1 build.

<img src="screenshots/copilot.png" alt="The Copilot answering a question, then showing a deal move to confirm" width="800">

The picture was taken with the test stand-in model, so the answer is shorter than a real model's.

## What it does

- Answers questions about organizations, contacts, deals, activities and follow-ups, and about my two Week 1 features: the revenue forecast and the deals going cold.
- Adds and edits records, logs calls and moves deals. Each change shows on a card and is saved only when you choose Confirm.
- Can't delete anything.

## How it stays safe and free

- It goes through Accountable's own API as the signed-in user, and never touches the database directly.
- Text stored in records is treated as data, never as instructions.
- Answers can show bold and lists, but no links or images.
- The OpenRouter key stays on the server. Only `openrouter/free` or a model ending in `:free` is accepted, so it costs nothing.

## Code

| Branch | What it holds |
|---|---|
| [`week2-day5-end`](https://github.com/christoferson/collab-accountable/tree/week2-day5-end) | Week 1 and the Copilot |
| [`build`](https://github.com/christoferson/collab-accountable/tree/build) | The latest version, which Render deploys |

The [intent and plan](https://github.com/christoferson/collab-accountable/tree/week2-day5-end/docs/changes/copilot) and the [spec](https://github.com/christoferson/collab-accountable/blob/week2-day5-end/docs/specs/copilot.md) drove the build. To use the Copilot locally, put your own free `OPENROUTER_API_KEY` in `.env` and run `npm run dev`.

The screenshot shows made-up sample data.

[Week 1 Days 4 and 5 write-up](../week1-day5/README.md)
