# Tables and lists

## Requirements

| ID | Requirement |
|---|---|
| T1 | Each table has a search box that filters rows as you type, across every column except the actions, ignoring case. A deal's value is searched as plain digits. |
| T2 | Clicking a column heading sorts by it. Clicking again reverses it. The sorted column shows an arrow. Text sorts ignoring case, numbers by size, stages in pipeline order and empty values last. |
| T3 | Each table has a button to add a record, and each row has edit and delete icon buttons with tooltips and accessible names. Clicking a record's name opens its page, including names of linked records. |
| T4 | Add and edit use the same form in a dialog. Forms show a message next to any invalid field and don't save until it is fixed. |
| T5 | Delete opens a confirmation that says what will also be deleted or cleared, with counts. Nothing is deleted until the user confirms, and the button can't be pressed until the counts have loaded. |

| List | Columns | Summary tiles above the table |
|---|---|---|
| Organizations | Name, Industry, Website, Contacts, Deals | Organizations, contacts, deals |
| Contacts | Name, Organization, Job title, Email, Phone, Status | Contacts, leads, qualified, customers |
| Deals | Name, Organization, Main contact, Stage, Value, Probability, Close date | Open deal value, won value, late deals |

## Screen

**Lists.** A title and add button, the summary tiles, then a panel holding the search box, the status filter (contacts only) and the table.
