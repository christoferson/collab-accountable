# Accountable: Week 2 Day 5, the Copilot and an import from HubSpot

Two additions to my Week 1 build, made with Claude Code. Each started from an intent, a spec and a plan.

## The Copilot

A panel where you ask about the CRM in plain English and have it make changes.

- Answers questions about organizations, contacts, deals, activities and follow-ups.
- Adds and edits records, logs calls and moves deals. Each change shows on a card and is saved only when you choose Confirm. It can't delete.
- Runs on OpenRouter's free models only, with the key kept on the server.

The [write-up with a screenshot](https://github.com/christoferson/collab-accountable/tree/main/week2-day5) has more.

## Final assignment: import from HubSpot

Upload an Excel workbook or CSV files exported from HubSpot, check a preview, then confirm. Companies, contacts and deals arrive linked as they were.

- Nothing is saved until you confirm.
- The preview shows each HubSpot deal stage beside the Accountable stage it will become, and you can change it.
- Records that already exist are skipped, so importing the same files again adds nothing.
- Rows that can't be imported are listed with the reason.
- Text from the files is treated as data, and files are limited in size and rows.

## Code

| Branch | What it holds |
|---|---|
| [`week2-day5-end`](https://github.com/christoferson/collab-accountable/tree/week2-day5-end) | Week 1 and the Copilot |
| [`week2-day5-end-w-import`](https://github.com/christoferson/collab-accountable/tree/week2-day5-end-w-import) | The same with the HubSpot import |

For the import, see its [intent and plan](https://github.com/christoferson/collab-accountable/tree/week2-day5-end-w-import/docs/changes/crm-import) and [spec](https://github.com/christoferson/collab-accountable/blob/week2-day5-end-w-import/docs/specs/import.md).
