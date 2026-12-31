# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first: it is a short summary of the whole product as it stands today, with an index of the area files in `docs/specs/`. Then read only the area files the current change touches. When a change alters what the product does, update every file it affects in the same change.

- `docs/spec.md`: the product, in short, and the index
- `docs/specs/`: the detail, one file per area
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the code standards to follow
- `docs/STATUS.md`: what's done so far

When a piece of work seems finished, ask the person whether it is, then update `docs/STATUS.md`. Do not put test counts in it: they go out of date with the next test.

## Handing over

- The person commits and pushes. Stage only when asked, and give the git commands with the branch they run on.
- Work in this repository. Do not branch or edit in another checkout, such as a public copy, unless the person names it.
- Before editing, check `git status` for work that waits for their commit, staged or not. Ask them to commit it first.
- Say what the person will now see in the app. If nothing looks different yet, say that first.
- With a plan in phases, say which phases are done and which are left.
- On Windows, stopping `npm run dev` can leave the backend running. Check that ports 8000 and 5173 are free, and stop a backend you started by the process id it printed (`Started server process [id]`).

## Editing and scripts

- Edit files with the editing tool, not with shell or Python scripts.
- On Windows, run a Python script with `python -X utf8`, or it reads, writes and prints in the system's encoding and can fail.

## Changes

Each change has a folder, `docs/changes/<branch name>/`, with its `intent.md` (what the change is for) and `plan.md` (how it will be done). Read only the folder for the current change, the one named after the branch you're on. The other folders are history.

## Checks

Run `npm run check` before you say a piece of work is done, and fix what it finds until it passes. It runs Prettier, ESLint, ruff, tsc, ty and gitleaks, then `npm test` with unit test coverage of at least 80%. It needs gitleaks on the PATH. While working, `npm run check:quick` runs the same without the end-to-end tests, and `npm run format` fixes the formatting.

Do not weaken a rule or silence a finding to make it pass. If a rule doesn't suit this project, ask first.

## Tests

See a new test fail without the change it covers before you count it. Have it check what the person sees, such as the color on screen, not a flag or attribute behind it.

While working, run only the tests that cover what you changed, and `npm run check` once at the end. Say before starting anything that takes more than a few minutes.

`npm test` runs the API types check, the backend tests (pytest), the frontend tests (type check and Vitest) and the end-to-end tests (Playwright in Chrome), one after the other, and stops with a non-zero exit code if any of them fails. Fix failures until it passes. Do not skip or delete a test to make it pass.

The end-to-end tests compare each screen with a reference image in `e2e/baseline/`. If you change how a screen looks on purpose, run `npm run test:e2e:update`, which rewrites every reference image and the screenshots in `docs/screenshots/`. Check the new images, and stage them with the change. Never update them just to make a failing test pass.
