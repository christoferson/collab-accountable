# Records

**Organization**: a company. It has many contacts and many deals.

**Contact**: a person, at one organization. A lead is a contact with the lead status, so there's no separate list of leads.

**Deal**: a potential sale, with one organization and optionally a main contact who works there.

**Activity**: something that happened, or needs to happen, with one contact or one deal. It is a note, call or email, or an automatic stage-change entry. It may have a follow-up date.

| Record | Field | Rules |
|---|---|---|
| Organization | name | Required, up to 200 characters |
| | website, industry, notes | Optional, up to 300, 100 and 5000 characters |
| Contact | name | Required, up to 200 characters |
| | organization | Required |
| | status | Required: lead (the form's default), qualified or customer |
| | email | Optional, up to 254 characters, must look like an email address |
| | phone, job title | Optional, up to 50 and 100 characters |
| Deal | name | Required, up to 200 characters |
| | organization | Required |
| | main contact | Optional, from people at that organization |
| | stage | Required: New, Qualified, Proposal, Negotiation, Won or Lost |
| | value | Required, whole US dollars, 0 to 2,000,000,000 |
| | probability | 0 to 100. Starts at the stage's usual value |
| | close date | Required. Expected date while open, actual date once Won or Lost. A past date is allowed |
| Activity | type | Note, call or email |
| | description | Required, up to 5000 characters |
| | when it happened | Date and time, now by default |
| | follow-up date | Optional, not before the day the activity happened |
| | done | For follow-ups |

Text is trimmed, and an empty optional box means no value.

Every organization, contact, deal and activity also records who added it and who last changed it (U9). The app fills these in; nobody can type or change them.
