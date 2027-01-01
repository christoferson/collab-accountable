# Screens

## Shell and addresses

**Shell.** A sidebar, 240 px wide, with the name, the tagline "Your sales at a glance.", the company name if one is set (N7) and the six sections. Beside it, a top bar above the content area. The top bar has no border or panel behind it: the search box (F1) is on the left, and on the right are the "Copilot" button (K1) and the person's initials, in a Sea Green circle with Midnight text.

**Initials menu.** The initials open a menu with the person's name and email, the theme choice (Light, Dark, System), "Company settings" (N1), "Import from HubSpot" (M1) and "Sign out". It works with the keyboard and tells screen readers which theme is chosen. Choosing a screen from it closes it and puts the focus back on the initials.

| Address | Screen |
|---|---|
| `/` | Dashboard |
| `/organizations`, `/organizations/:id` | Organizations list and page |
| `/contacts`, `/contacts/:id` | Contacts list and page |
| `/deals`, `/deals/:id` | Deals list and page |
| `/pipeline` | Pipeline |
| `/insights` | Insights |
| `/import` | Import from HubSpot ([import.md](import.md)) |
| `/settings` | Company settings ([settings.md](settings.md)) |
| anything else | "Page not found" |

Signed out, each of these shows the sign-in screen.

## Sign-in screen

**Sign-in.** A single panel in the middle of the page, with no sidebar or top bar: the name, the tagline, an email box, a password box and a "Sign in" button. The button can't be pressed again while it waits. A wrong email or password says "Email or password is wrong." If Supabase can't be reached, it says so and offers to try again.

## Detail pages

**Detail pages.** A header with the breadcrumb, name, edit and delete buttons. Below it, a details panel that ends with "Added by" and "Last changed by", panels for linked records, and the timeline with a "Log activity" button on contact and deal pages. A record that doesn't exist says so and offers a way back to the list.

| ID | Requirement |
|---|---|
| B1 | Each detail page (organization, contact, deal) shows a breadcrumb above its title, such as "Deals > Fleet tracking rollout". Earlier steps are links back to the list, and the current page is plain text. |
| B2 | The list pages have a colored icon badge beside the title (Organizations Sea Green, Contacts Coral, Deals Marigold) and the summary tiles above. The Organizations list and the organization and contact pages show initials in a colored circle. |

## Dialogs

**Dialogs.** Forms and delete confirmations are centered on a dimmed backdrop. The delete button is Raspberry with white bold text and names the record type ("Delete organization").
