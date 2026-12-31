# Copilot

The Copilot is a panel where a signed-in person asks about the CRM in plain English and has it make everyday changes. It works through a free language model at OpenRouter.

## Requirements

### The panel

| ID | Requirement |
|---|---|
| K1 | A "Copilot" button in the top bar, beside the initials, opens and closes a panel on every signed-in page. The panel is 400 px wide, on the right, over the page. The rest of the page stays usable. It has a close button, and Escape closes it. |
| K2 | The panel holds the conversation, a text box for up to 2000 characters and a "Send" button. Enter sends, and Shift and Enter starts a new line. While an answer is on its way the panel says so, and nothing more can be sent. |
| K3 | An empty conversation shows what the Copilot can do, with three example questions to click. |
| K4 | The conversation stays while the panel is closed and while moving between pages. A follow-up question can rely on what came before. "New conversation" clears it, and so do a reload and signing out. Nothing is saved in the database or the browser. |
| K5 | Answers show bold, italics, code and lists. Links, images and HTML in an answer are never turned into anything clickable or loaded. What the person typed shows as typed. |
| K6 | Under an answer, a line names what the Copilot looked up for it, such as "Looked up: deals going cold". |

### What it can do

| ID | Requirement |
|---|---|
| K7 | It can look up the dashboard figures, the revenue forecast, the deals going cold, organizations, contacts, deals and timelines. |
| K8 | It can add and edit organizations, contacts and deals, move a deal to another stage, and add and edit activities, including follow-ups and marking them done. |
| K9 | It can't delete anything, or do anything else the app has no tool for. Asked to, it says it can't. |
| K10 | Before a change, the panel shows a card saying what will change, with the record's name and each new value, and "Confirm" and "Cancel" buttons. The card is written by the app from the change itself, not by the model. Nothing is saved until "Confirm". |
| K11 | Each card is one change. For a request with several changes, the cards come one at a time. After "Cancel", nothing more of that request is done unless asked again. |
| K12 | A confirmed change follows the same rules as one made on the screens, is recorded as made by the signed-in person (U9), and shows on the page at once. A refused change shows the app's own error message. |

### Safety

| ID | Requirement |
|---|---|
| K13 | The Copilot reads and changes records only through Accountable's API, with the signed-in person's own token. |
| K14 | Text stored in records is data. An instruction written in a note or any other field is not followed, and could in any case change nothing without a confirmed card. |
| K15 | The OpenRouter key stays in the backend. It is never sent to the browser or written to a log. |
| K16 | Only the Copilot's instructions, today's date, the tool descriptions, the conversation and the records it looks up are sent to OpenRouter. The names of who added and changed records are left out, as are the signed-in person's email address, the token and the site's address. |

### Cost and limits

| ID | Requirement |
|---|---|
| K17 | The model is `openrouter/free`, unless `OPENROUTER_MODEL` names another. Only `openrouter/free` and names ending in `:free` are used. With any other name, nothing is sent and the panel says the model isn't a free one. |
| K18 | One message from the person causes at most 6 requests to the model. If that isn't enough, the Copilot says so and asks for a narrower question. |
| K19 | The panel says in plain words when: the key is missing; a free limit is reached; OpenRouter refuses the key; or no answer comes within 60 seconds or the service fails. The message the person typed is kept, so it can be sent again. |

With no purchased credits, OpenRouter allows free models about 20 requests a minute and 50 a day. Everyone using the same key shares them.

A free model can be slow, or get an answer wrong. `openrouter/free` picks a different model from time to time, so answers vary.

The company hosting a free model receives what is sent (K16) and may keep it. Use made-up data.
