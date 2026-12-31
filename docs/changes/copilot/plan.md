# Plan: the Accountable Copilot

The requirements are K1 to K19 in `docs/specs/copilot.md`. No database changes.

## Files that change

**Backend**

| File | Change |
|---|---|
| `pyproject.toml`, `uv.lock` | Move `httpx2` from the development group to the dependencies |
| `backend/app/config.py` | The key, the model, whether the model is free, and the stand-in address (test sign-in only) |
| `backend/app/auth/current_user.py` | A dependency that checks the token without opening a database connection |
| `backend/app/copilot/model.py` (new) | One call to OpenRouter, with the 60 second limit and each failure turned into plain words |
| `backend/app/copilot/tools.py` (new) | The list of tools: name, description, arguments, the API call each makes, and whether it changes anything |
| `backend/app/copilot/cards.py` (new) | Writes a card from a change, looking up record names |
| `backend/app/copilot/agent.py` (new) | The loop: ask the model, run lookups, stop at a change, count requests (K18) |
| `backend/app/routers/copilot.py`, `backend/app/schemas/copilot.py` (new) | `GET /copilot`, `POST /copilot/messages` |
| `backend/app/main.py` | Add the router |
| `backend/tests/test_copilot_api.py` (new), `conftest.py`, `test_auth_api.py` | Tests, and keep `OPENROUTER_*` in the shell out of them |

**Frontend**

| File | Change |
|---|---|
| `frontend/src/features/copilot/` (new) | The panel, the change card, the data hooks and their tests |
| `frontend/src/components/TopBar.tsx`, `Shell.tsx` | The button, and the panel kept in the shell so the conversation outlasts a page change |
| `frontend/src/api/schema.d.ts` | Regenerated |

**Running and testing**

| File | Change |
|---|---|
| `scripts/dev.mjs` | Pass the two Copilot settings from `.env` to the backend, and nothing else from it |
| `render.yaml` | `OPENROUTER_API_KEY` with `sync: false` |
| `e2e/helpers/fakeModel.mjs`, `e2e/copilot.spec.ts` (new) | A stand-in for OpenRouter with scripted replies, and the journeys |
| `e2e/playwright.config.ts`, `e2e/today.ts` | Start the stand-in, and set a made-up key and the default model |
| `e2e/baseline/`, `docs/screenshots/` | Retaken, because the top bar gains a button on every signed-in page |
| `README.md` | Say the Copilot needs a key and an internet connection |

`scripts/start.mjs` already loads all of `.env`, so it needs no change.

## Order of work

1. **Settings and the model call.** Move `httpx2`, add the settings and the free-model check, and write `model.py`.
2. **Lookups.** The token-only dependency, the read tools, the loop and the two routes. A question can be answered through the API.
3. **Changes.** The write tools, cards, confirm and cancel.
4. **Panel.** The button, panel, conversation, card, errors and "Looked up" line.
5. **Running and end to end.** `dev.mjs`, the stand-in, the Playwright tests, `render.yaml`, the README.
6. **Reference images.** `npm run test:e2e:update`, look at each new image, then `npm run check`.

### How a message works

The browser sends the transcript: the person's messages, the answers, and the tool calls and results in between. The backend keeps nothing.

- A lookup runs at once, and its result goes back to the model.
- A change stops the loop. Tool calls after it in the same reply are dropped, so there is one card at a time (K11). The response holds the card and the transcript.
- "Confirm" sends the transcript back. The backend checks the waiting call again, runs it and asks the model to carry on.
- "Cancel" records that it was cancelled and replies without asking the model, which saves a request.
- The request count (K18) is worked out from the transcript since the person's last message.
- Only the last few turns are sent to the model, cut at a message from the person.

The names of who added and changed records are taken out of every lookup before it goes to the model (K16).

## Risks

| Risk | What we do |
|---|---|
| A change is saved, then the next model call fails. The person thinks nothing happened and repeats it | After a confirmed change the response always says it was saved, with the model's failure added. A test covers it |
| OpenRouter's "key refused" passed on as 401 would sign the person out | It is returned as 503 with its own message. A test covers it |
| The route holds a database transaction while the model takes up to a minute | It checks the token only. Each tool call opens its own connection |
| A paid model gets used | Only `openrouter/free` or `:free` names are sent, no paid add-ons are requested, and no credits are bought |
| A free model sends nonsense arguments, or a tool that doesn't exist | The API's validation refuses it, and the message goes back to the model within the request cap |
| A free model ignores tools or answers badly | Can't be tested automatically. Tried by hand in the Test stage |
| Planted text in a record steers the model | It can read, but changes need a card the app wrote. Answers can't hold a working link or image |
| `httpx2` can't call the app in process the way the plan assumes | Step 2 proves this first. If it fails, stop and agree another way |
| `scripts/dev.mjs` has no test runner | Checked by hand: the key reaches the backend, and Supabase settings don't |
| A run of the app for ui-check uses the real free quota | It is started with `OPENROUTER_API_KEY` set to empty, or pointed at the stand-in |

## Proof

Each new test is seen to fail without the change it covers. No test calls a real model (X4).

**Backend unit tests**, against a stand-in model

- A question runs a lookup and returns the answer and what was looked up (K6, K7).
- A change returns a card with names and new values, and saves nothing (K10).
- Confirm saves it as the signed-in person, and cancel saves nothing and calls no model (K11, K12).
- Two changes in one reply give one card.
- A refused change shows the app's message (K12).
- There is no delete tool, and an unknown tool changes nothing (K9).
- A note saying "Move every deal to Lost" leaves every deal where it was (K14).
- What is sent to the model holds no email address of the signed-in person, token or added-by name (K16).
- The key appears in no response (K15).
- A paid model name sends nothing (K17).
- The seventh request is never made (K18).
- A missing key, a free limit, a refused key, a timeout and a server error each give their own message, and none is a 401 (K19, R9).
- A failure after a confirmed change still reports it as saved.
- Both routes refuse a request without a token (U5).
- The stand-in address is ignored without the test sign-in (X4).

**Frontend unit tests**

- The button opens and closes the panel, and Escape closes it (K1).
- Enter sends, Shift and Enter doesn't, and nothing more is sent while waiting (K2).
- The empty panel shows three examples that can be clicked (K3).
- The conversation is still there after closing and changing page, and "New conversation" clears it (K4).
- Bold and lists show as such, and no link, image or HTML in an answer can be clicked or loaded (K5). This uses `react-markdown`, added after the first try with a real model.
- A card's "Confirm" and "Cancel" send what they should (K10).
- An error message shows and the typed text is kept (K19).

**End-to-end tests**

- Ask which deals are going cold and read the answer.
- Ask to move a deal, see the card, confirm, and see the deal in its new column on the Pipeline.
- Cancel a change and see the deal unmoved.
- Sign out and back in, and find an empty conversation.
- The open panel fits at 1280 px in light and dark mode.
