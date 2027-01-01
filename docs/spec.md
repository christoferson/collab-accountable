# Accountable spec

This spec describes the whole product as it stands today. It uses the stack in `docs/TECH_STACK.md` and the look in the brand guidelines (`.claude/skills/brand`).

## The problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies we deal with, who our contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## The product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it is a sales CRM for a small sales team, shared on the web and used every day. Everyone signs in and works on the same organizations, contacts and deals, and each record shows who added it. It uses Supabase for sign-in and data, and OpenRouter for the Copilot, and talks to no other system. It should feel sharp, modern and professional, and be a pleasure to use.

It has six sections:

| Section | What it is for |
|---|---|
| Dashboard | The landing page: how sales are going at a glance |
| Organizations | The companies we do business with, with their contacts and deals |
| Contacts | The people we deal with, including leads and customers, each with a timeline |
| Deals | The potential sales, each with a timeline |
| Pipeline | The deals as cards on a board, one column per stage |
| Insights | A forecast of revenue by month, and the open deals going cold |

On every one, a Copilot panel answers questions about the CRM in plain English and makes changes the person confirms.

A team moving from HubSpot can import its companies, contacts and deals from the files HubSpot exports, after checking a preview.

A company settings page holds the company's name, shown in the sidebar, and the number of quiet days before a deal counts as going cold.

## Index

The detail is in one file per area, in `docs/specs/`.

| File | What it covers | IDs |
|---|---|---|
| [general.md](specs/general.md) | Running the app, saving, checks, hooks, settings, supported browser | G1 to G8 |
| [accounts.md](specs/accounts.md) | Signing in and out, people, access, who added each record | U1 to U10 |
| [records.md](specs/records.md) | Organization, contact, deal and activity, with their fields and rules | |
| [tables.md](specs/tables.md) | The organization, contact and deal lists | T1 to T5 |
| [screens.md](specs/screens.md) | The shell, top bar, addresses, sign-in screen, detail pages and dialogs | B1, B2 |
| [search.md](specs/search.md) | The search box in the top bar | F1 to F4 |
| [organizations.md](specs/organizations.md) | Organizations | O1 to O3 |
| [contacts.md](specs/contacts.md) | Contacts | C1 to C4 |
| [deals.md](specs/deals.md) | Deals, probabilities and late deals | D1 to D8 |
| [pipeline.md](specs/pipeline.md) | The board and its summary strip | P1 to P8, B4 |
| [activities.md](specs/activities.md) | Activities, follow-ups and timelines | A1 to A5 |
| [dashboard.md](specs/dashboard.md) | Figures, charts, lists and how they are worked out | H1 to H7, B3 |
| [insights.md](specs/insights.md) | The revenue forecast and the deals going cold | I1 to I12 |
| [copilot.md](specs/copilot.md) | The Copilot panel, what it can do, its safety and its free limits | K1 to K19 |
| [import.md](specs/import.md) | Importing from HubSpot: files, mapping, preview, repeats and safety | M1 to M17 |
| [settings.md](specs/settings.md) | Company settings: the company name and the going-cold days | N1 to N9 |
| [sample-data.md](specs/sample-data.md) | What `npm run seed` loads | S1 to S4 |
| [look-and-feel.md](specs/look-and-feel.md) | Theme, brand, money, dates and tone | L1 to L7 |
| [design.md](specs/design.md) | Repository layout, libraries, data model, layers, database, API and frontend | |
| [testing.md](specs/testing.md) | Test layers, the test sign-in and reference images | X1 to X4 |
| [deployment.md](specs/deployment.md) | The built app and Render | R1 to R9 |

## Not part of the product

Roles and permissions (everyone can do everything); a sign-up page; signing in with Google or magic links; resetting a password; a history of changes beyond who added a record and who last changed it; moving data from a local SQLite file to Supabase; phone layouts; AI features other than the Copilot; deleting through the Copilot; saved conversations; voice or files; paid models; email, calendar or phone integrations; currencies other than US dollars; reports beyond the dashboard, the revenue forecast and the deals going cold; tags or custom fields; changing the pipeline stages; exporting data; importing from anything but HubSpot's files, or anything but companies, contacts and deals; updating records by import, or undoing an import; company settings other than the name and the going-cold days, such as a logo; settings for one person beyond the theme.
