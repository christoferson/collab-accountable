# Import from HubSpot

A signed-in person brings companies, contacts and deals over from HubSpot by uploading the files HubSpot exports, checking a preview and confirming.

## Requirements

### Files

| ID | Requirement |
|---|---|
| M1 | "Import from HubSpot", in the initials menu, opens the import screen at `/import`. |
| M2 | It takes HubSpot's export as an Excel workbook (`.xlsx`) or as CSV files in UTF-8, up to three files. Each sheet or CSV file is recognized as companies, contacts or deals by its column names, not by its name. Any of the three may be left out. |
| M3 | A file is refused, with a plain message naming it, when it is over 2 MB, isn't an `.xlsx` or `.csv` file, can't be read, lacks a column it needs (below), has more than 1000 rows of one type, or gives the same type twice. |

| Type | Columns needed | Columns also used |
|---|---|---|
| Companies | Company name | Record ID, Company Domain Name, Industry |
| Contacts | First Name, Last Name, Associated Company | Record ID, Email, Phone Number, Job Title, Associated Company IDs |
| Deals | Deal Name, Deal Stage, Close Date, Associated Company | Amount, Currency, Associated Company IDs, Associated Contact, Associated Contact IDs |

Other columns are ignored.

### What each record becomes

| Accountable | From HubSpot |
|---|---|
| Organization name, website, industry | Company name, Company Domain Name, Industry |
| Contact name | First Name and Last Name, or whichever there is |
| Contact email, phone, job title | Email, Phone Number, Job Title |
| Contact status | Lead |
| Deal name, stage | Deal Name, and Deal Stage as mapped (M7) |
| Deal value | Amount, rounded to whole US dollars, or 0 if empty |
| Deal close date | The date in Close Date, as written, without the time |
| Deal probability | The stage's usual value |
| Deal main contact | Associated Contact |

| ID | Requirement |
|---|---|
| M4 | A contact or deal goes to the organization its Associated Company IDs point to in the companies sheet, or else the one with the Associated Company name, in the file or already in Accountable. With several companies, the first is used. |
| M5 | A deal's main contact is its first associated contact, when that person is at the deal's organization. Otherwise the deal comes in without one, and the preview says so. |
| M6 | A deal whose Currency is anything but USD or empty is left out, because Accountable holds US dollars only. |

### Stages

| ID | Requirement |
|---|---|
| M7 | The preview lists each deal stage found, with the number of deals, beside the Accountable stage it will become, which the person can change. Appointment Scheduled starts as New, Qualified To Buy as Qualified, Presentation Scheduled and Decision Maker Bought-In as Proposal, Contract Sent as Negotiation, Closed Won as Won and Closed Lost as Lost. Capital letters make no difference. |
| M8 | A stage with no starting guess has none chosen, and "Import" can't be pressed until every stage has one. |

### Preview and import

| ID | Requirement |
|---|---|
| M9 | The preview shows, for each type, how many records will be added and how many skipped as already there. It lists each row that will be left out with its sheet or file, row number, name and reason, and each deal that will come in without its main contact. |
| M10 | A row is left out when it has no organization, a deal has no close date, or a value breaks a rule in [records.md](records.md), such as a name over 200 characters or an email that isn't an address. The other rows are still imported. |
| M11 | Nothing is saved until "Import" is pressed. The files are then read and checked again, so records added since the preview are skipped, and everything is saved together or nothing is. |
| M12 | Afterwards the screen says how many of each were added, skipped and left out, and the new records show at once. |
| M13 | An imported record follows the same rules as one added by hand, and records the person who imported it (U9), not HubSpot's owner. A new deal goes to the top of its stage's column, in the file's order, and gets no timeline entry. |

### Importing again

| ID | Requirement |
|---|---|
| M14 | A record that already exists is skipped and left as it is. An organization matches on its name, a contact on its email (or, without one, its name and organization) and a deal on its name and organization, ignoring capital letters and spaces at either end. |
| M15 | A record that appears twice in the files is added once. |

There is no undo. Records imported by mistake are deleted like any others.

### Safety

| ID | Requirement |
|---|---|
| M16 | Text from a file is stored and shown as plain text. It is never run, rendered as HTML or turned into a link to load. The Copilot treats it as data, as it does all stored text (K14). |
| M17 | Only cell values are read from a workbook: no formula or macro is run. A workbook that unpacks to more than 20 MB is refused. The files are not kept. |

## Screen

**Import.** The title, a line saying which files to export from HubSpot, and a file box with a "Preview" button. The preview has three tiles (organizations, contacts, deals) with the counts, the stage choices, the lists of rows left out, and "Import" (Sea Green) and "Cancel" buttons. "Import" can't be pressed twice, or when there is nothing to add. While a file is being read or saved, the screen says so. It follows the look of the other screens in light and dark mode.
