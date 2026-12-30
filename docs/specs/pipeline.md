# Pipeline

## Requirements

| ID | Requirement |
|---|---|
| P1 | One column per stage, in order: New, Qualified, Proposal, Negotiation, Won, Lost. Each deal is a card. |
| P2 | A card can be dragged to another column or to another place in its own column. It can be dropped at any position, and it stays there after a refresh. |
| P3 | Dragging works with the keyboard as well as the mouse, and each step is announced to screen readers. |
| P4 | A drop to another column changes the deal's stage and probability (D3), applies D7 and adds a timeline entry (A5). A drop within the same column only changes order. |
| P5 | Each column header shows the stage, count, total value and an add button. Open columns also show expected revenue. Won and Lost say "Closed deals". |
| P6 | Cards and totals update as soon as a card moves, before the server replies. If the server rejects the move, the card goes back and an error message shows, which can be dismissed. |
| P7 | A column's add button opens the deal form with the stage fixed to that column. |
| P8 | Cards show deal name, organization, value, probability and close date. Late cards show a "Late" label. Clicking a card's name opens the deal page. |

A new deal goes to the top of its stage's column, wherever it was added.

## Screen

**Pipeline.** The summary strip, then six columns holding cards. In light mode each column is a darker tint of the page; in dark mode it is a lighter tint, so the black cards stand out. Columns are at least 176 px wide and the board scrolls sideways when they don't fit. While dragging, the card lifts with a shadow and leaves a gap where it will land.

| ID | Requirement |
|---|---|
| B4 | The Pipeline has a summary strip of four tiles: open pipeline, expected revenue, late deals and open value by stage. |
