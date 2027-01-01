# Company settings

Two settings that the whole team shares: the company's name, and how long a deal can be quiet before it counts as going cold.

## Requirements

| ID | Requirement |
|---|---|
| N1 | "Company settings", in the menu under the person's initials, opens `/settings`. Everyone who is signed in can see and change the settings. |
| N2 | The page has one panel with a "Company name" box, a "Days before a deal is going cold" box, a line saying what the number does, and a "Save" button. Nothing changes until "Save". The button can't be pressed again while it waits. |
| N3 | The company name is optional, up to 100 characters. Spaces at either end are removed, and an empty box means no name. |
| N4 | The days are a whole number from 1 to 365, and start at 21. A value that breaks a rule is marked beside its box, as in other forms, and nothing is saved. |
| N5 | After saving, the page says "Settings saved". It shows who last changed the settings and when, and shows no such line until someone has saved. |
| N6 | When two people save, the later save wins, as with records. |
| N7 | A company name, once set, shows in the sidebar under "Accountable" and the tagline. It is plain text, and a long one wraps inside the sidebar, even one with no spaces. Without a name, the sidebar looks as it does without this setting. |
| N8 | The "Going cold" panel (I9) and the Copilot's look-up of it (K7) use the saved number of days. The panel's text gives the number, as "1 day" when it is one. |
| N9 | The Copilot can't change the settings. |

The sign-in screen doesn't show the company name, since the settings can be read only by someone signed in (U5).
