# Deals

| ID | Requirement |
|---|---|
| D1 | Fields as in "Records". |
| D2 | When a deal is created, its probability starts at its stage's usual value. The user can overwrite it. |
| D3 | When a deal's stage changes, by drag or by edit, its probability takes the new stage's usual value. In the form, the box updates when the stage is picked. A probability set by hand stays until the stage changes. |
| D4 | A deal is late when its stage is not Won or Lost and its close date is before today. Late deals show a "Late" label in the deals table, on the pipeline card, on the deal page and in the deal lists on organization and contact pages. |
| D5 | The deals table shows stage and probability for each deal. |
| D6 | The deal page shows details, who added it and who last changed it, organization and main contact links, and a timeline. |
| D7 | Moving a deal to Won or Lost sets its close date to today, so revenue won lands in the month it was won. Moving it back to an open stage keeps that date, which can make the deal late straight away. |
| D8 | Deleting a deal deletes its activities. |

Usual probabilities are New 5%, Qualified 20%, Proposal 45%, Negotiation 70%, Won 100% and Lost 0%.

The main contact choice offers only people at the chosen organization, and changing the organization clears a contact from elsewhere. The backend refuses any other combination.

When an edit changes the stage, the deal goes to the top of its new column, the new stage's usual probability replaces any probability sent with the edit, and D7 applies.
