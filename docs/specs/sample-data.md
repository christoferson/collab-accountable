# Sample data

| ID | Requirement |
|---|---|
| S1 | The database is filled when it is new, and by `npm run seed`. 8 organizations in different industries, 20 contacts (6 leads, 7 qualified, 7 customers), 31 deals and 47 activities (27 stage-change entries and 20 logged ones). Each shows as added by "Sample data". |
| S2 | Deals: 4 New, 4 Qualified, 4 Proposal, 3 Negotiation, 12 Won spread over the last 6 months with at least one in every month, 4 Lost spread over the last 6 months. Open deals have close dates over the next 3 months, and 3 of them are late. |
| S3 | Activities: spread over the last 60 days across contacts and deals. At least 5 follow-ups are due in the next 14 days, at least 3 are overdue, and a few are done. Deals have stage-change entries that fit their current stage. |
| S4 | Every screen has data. Every chart shows non-zero data in each of the last 6 months. |

Dates in the sample data are offsets from today, so they change between resets.

Loading the sample data also puts the company settings back to how they start: no name, and 21 days (N4).
