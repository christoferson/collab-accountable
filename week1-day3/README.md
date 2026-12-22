# Accountable: Week 1 Day 3 build

A sales CRM for one person, built with Claude Code from an intent, a spec, a chosen mockup and a nine-phase plan. The documents that drove it are in the pull request folder: [community_contributions/christoferson](https://github.com/christoferson/collab-accountable/tree/share-day3/community_contributions/christoferson).

The code lives in a private repository, so this page shows the result with screenshots.

## From mockup to build

I asked for three mockups and picked the calm one. The screens below were then built to match it. The first pair is the mockup and the second pair is the app.

| Mockup | Built |
|---|---|
| ![Dashboard mockup](mockups/mockup-1-calm-dashboard.png) | ![Dashboard](screenshots/dashboard.png) |
| ![Pipeline mockup](mockups/mockup-1-calm-pipeline.png) | ![Pipeline](screenshots/pipeline.png) |

The built screens show the sample data on a fixed date (15 June 2026), which is how the screenshot tests take them.

## The other screens

| Organizations | Organization |
|---|---|
| ![Organizations](screenshots/organizations.png) | ![Organization](screenshots/organization.png) |

| Contacts | Contact |
|---|---|
| ![Contacts](screenshots/contacts.png) | ![Contact](screenshots/contact.png) |

| Deals | Deal |
|---|---|
| ![Deals](screenshots/deals.png) | ![Deal](screenshots/deal.png) |

## How it was built

1. An interview with the agent turned a rough idea into `intent.md`.
2. The agent wrote `spec.md` with an ID for every requirement, then three mockups. I chose one.
3. `plan.md` split the work into nine phases, each with a "done when". A traceability table mapped every requirement to a phase and a test.
4. The agent built one phase at a time and stopped after each for me to approve it.
5. A review against `REVIEW.md`, with one agent per pass (bugs, security, spec match, tests), found five problems that had to be fixed. They are fixed.

## What it does

- Dashboard with four figures, a revenue line chart, a deals bar chart, a pipeline funnel, follow-ups and recent activity.
- Organizations, contacts and deals, each with search, sorting, add, edit and delete, and a detail page with a breadcrumb back to the list.
- Notes, calls and emails with follow-up dates, shown on the record's timeline.
- A pipeline board where cards are dragged between and within columns, with the mouse or the keyboard.

## Tests

128 backend tests, 153 front-end tests and 63 end-to-end tests in Chrome, including a comparison of each screen with a reference image.
