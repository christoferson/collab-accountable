# Search

## Requirements

| ID | Requirement |
|---|---|
| F1 | A search box in the top bar, on every signed-in page, finds organizations, contacts and deals by any part of their name, ignoring case. |
| F2 | Matches show in a list under the box, grouped as Organizations, Contacts and Deals. A contact or deal also shows its organization. The list scrolls when it is long, and says "No matches" when there are none. |
| F3 | Clicking a match, or choosing it with the arrow keys and Enter, opens its page and clears the box. Escape closes the list. Screen readers are told how many matches there are. |
| F4 | The search runs in the browser over the records it already holds, so it behaves the same on SQLite and Postgres. |

The search boxes above the three tables stay as they are (T1).
