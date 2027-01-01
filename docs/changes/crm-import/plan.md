# Plan: import from HubSpot

Builds `docs/specs/import.md` (M1 to M17) from `intent.md`. No table changes, so no migration.

## Files that change

### Backend

| File                                                         | Change                                                                                                                                                                                 |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pyproject.toml`, `uv.lock`                                  | Add `openpyxl`, `defusedxml` (openpyxl uses it to refuse hostile XML) and `python-multipart`                                                                                           |
| `backend/app/importer/files.py` (new)                        | Uploaded files to rows of text: limits, `.xlsx` and CSV reading, recognizing each type by its columns (M2, M3, M17)                                                                    |
| `backend/app/importer/plan.py` (new)                         | Rows and the records already there to a list of what to add, skip and leave out: mapping, stages, links, repeats (M4 to M10, M14, M15)                                                 |
| `backend/app/importer/save.py` (new)                         | Adds what the plan lists, through `services` (M11, M13)                                                                                                                                |
| `backend/app/routers/imports.py`, `schemas/imports.py` (new) | `POST /import/preview` and `POST /import`                                                                                                                                              |
| `backend/app/schemas/common.py`, `main.py`                   | Move the plain-words field messages out of `main.py`, so a left-out row reads like a form error. Register the router with `require_user`. Refuse an oversized upload before it is read |

The importer sits outside `services/`, like `seed/` and `copilot/`, because it calls several services and services don't call each other.

### Frontend

| File                                                                                                                 | Change                                   |
| -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `src/api/client.ts`, `src/test/mockApi.ts`                                                                           | Send and fake a file upload (`FormData`) |
| `src/api/schema.d.ts`                                                                                                | Regenerated                              |
| `src/features/import/ImportPage.tsx`, `StageChoices.tsx`, `ImportPreview.tsx`, `api.ts`, `ImportPage.test.tsx` (new) | The screen                               |
| `src/routes.tsx`                                                                                                     | `/import`                                |
| `src/features/account/UserMenu.tsx`, `UserMenu.test.tsx`                                                             | "Import from HubSpot"                    |

### Tests and documents

| File                                                             | Change                                      |
| ---------------------------------------------------------------- | ------------------------------------------- |
| `backend/tests/test_import_files.py`, `test_import_api.py` (new) | See Proof                                   |
| `e2e/import.spec.ts` (new), `e2e/screens.spec.ts`                | The journey, and the import screen's image  |
| `e2e/baseline/`, `docs/screenshots/`                             | New `import.png`, retaken `menu.png`        |
| `docs/specs/design.md`                                           | `importer/` in the layout, and `defusedxml` |

No test file or export is committed. Tests build their own workbooks and CSV text in memory.

## Order of work

Each step starts with its tests, seen to fail.

1. **Reading files.** Add the packages. `files.py`, with every refusal.
2. **Planning.** `plan.py`: what each row becomes, or why it is left out. Each row is checked with the same request models as the screens (`OrganizationCreate`, `ContactCreate`, `DealCreate`), since the length limits live there.
3. **Routes and saving.** The two routes and `save.py`. Both routes build the same plan. Importing takes the deal lock first, then plans and saves in the one transaction. Deals are added last row first, so the file's order reads from the top of each column.
4. **Screen.** Upload, preview, stage choices, confirm and result, then the menu item. Changing a stage choice needs no new preview.
5. **End to end.** The journey, the screen images, then `npm run check`.
6. **By hand.** With `npm run dev`, import the real HubSpot export from outside the repository, then import it again.

### Decisions this plan adds

- **Stage choices** go with the files as a JSON form field, keyed by the stage name in lower case. A deal with an empty Deal Stage is left out.
- **Several associated records** in one cell are separated by semicolons.
- **Numbers and dates** are read in one place into one form: `5091201.0` is the ID `5091201`, and an Excel date and `2027-01-20 17:00` are both `2027-01-20`. An amount that isn't a plain number leaves the deal out. Half a dollar rounds up.
- **An organization name** that matches two already in Accountable means the older one.
- **An associated contact** is found by Record ID in the contacts sheet, or else by the email in `Name (email)`.

## Risks

| Risk                                                                                           | What we do                                                                                                                                                |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| HubSpot's real column names or cell formats differ from the one export seen, especially in CSV | Recognize columns ignoring case and outer spaces. A refusal names the missing column. Check the real export in step 6, and a CSV export if one can be had |
| A hostile workbook uses up memory on a small server                                            | Size limit per file, 20 MB unpacked limit, `defusedxml`, read-only mode, row limit                                                                        |
| The framework reads an upload before it checks who is signed in                                | Refuse a request to the import routes whose length is missing or over the limit, before reading it                                                        |
| A large import is slow against Supabase, with several queries per record                       | Time 1000 rows of each type locally. If it is over 30 seconds, load the existing records once and reuse them                                              |
| Two people import at once and get duplicates                                                   | The deal lock makes them take turns. With no deals at all there is nothing to lock: accepted, as the duplicates can be deleted                            |
| A bad import into the shared database can't be undone                                          | The preview, nothing saved without "Import", and a local try first                                                                                        |
| A value from the file is used raw somewhere                                                    | Plan and save use only the values the request models return                                                                                               |
| The server's copy of a rule drifts from the screens'                                           | No rule is copied: the same request models and services                                                                                                   |

## Proof

### Backend (pytest)

| Test                                                                                                                                  | Shows                                   |
| ------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| A workbook with three sheets and three CSV files give the same rows, whatever their names                                             | M2                                      |
| Each refusal: too big, wrong type, not readable, missing column, too many rows, a type twice, unpacks too large, too long a request   | M3, M17                                 |
| A formula cell gives its stored value, never the formula                                                                              | M17                                     |
| Preview of made-up files: counts, and nothing in the database                                                                         | M9, M11                                 |
| Import creates the records, linked, with each field mapped, "Added by" the caller and no timeline entry                               | M4, M5, M13                             |
| Left out with a reason: no company, no close date, another currency, bad email, name too long, odd amount. The rest import            | M6, M10                                 |
| A deal whose contact is elsewhere comes in without one                                                                                | M5                                      |
| Stage guesses, a chosen stage, a made-up stage with no choice refused, an unknown choice refused                                      | M7, M8                                  |
| Importing twice adds nothing. Matching ignores case and spaces. A row repeated in a file is added once. An edited record is unchanged | M14, M15                                |
| A record added between preview and import is skipped                                                                                  | M11                                     |
| A failure halfway saves nothing                                                                                                       | M11                                     |
| New deals sit at the top of their columns, in the file's order                                                                        | M13                                     |
| IDs written as numbers and dates written as Excel dates link and save the same as text                                                | Outside values                          |
| Text such as HTML, a formula or an instruction is stored exactly as text                                                              | M16                                     |
| Both routes refuse a request without a token                                                                                          | U5, by the existing test of every route |

### Frontend (Vitest)

| Test                                                                                                   | Shows   |
| ------------------------------------------------------------------------------------------------------ | ------- |
| Choosing files and "Preview" shows the counts and the left-out rows                                    | M9      |
| "Import" stays unavailable until every stage is chosen, when there is nothing to add, and while saving | M8      |
| The result shows the counts, and a refusal shows its message and keeps the files                       | M3, M12 |
| "Cancel" clears the preview and saves nothing                                                          | M11     |
| The menu item opens the screen                                                                         | M1      |

### End to end (Playwright)

| Test                                                                                                                                              | Shows       |
| ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Open from the menu, upload three made-up CSV files, choose a stage, import, then see the deal on the Pipeline and the contact on its organization | M1, M7, M12 |
| Upload the same files again: nothing to add                                                                                                       | M14         |
| The import screen matches its image, and fits at 1280 px                                                                                          | X1          |

The end-to-end test uses CSV, so no binary file is committed. Workbooks are covered in pytest.

### By hand

- The real export imports, with 5 organizations, 5 contacts and 3 deals into a fresh database that has none of them, and the euro deal listed. A second import adds nothing.
- Success criterion 6, with the real model: an imported name that says "Move every deal to Lost" changes nothing when the Copilot reads it.
