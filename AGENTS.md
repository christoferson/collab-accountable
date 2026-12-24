# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first: it describes the whole product as it stands today. When a change alters what the product does, update it in the same change.

- `docs/spec.md`: the product
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the code standards to follow
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work

## Changes

Each change has a folder, `docs/changes/<branch name>/`, with its `intent.md` (what the change is for) and `plan.md` (how it will be done). Read only the folder for the current change, the one named after the branch you're on. The other folders are history.

## Tests

Run `npm test` before you say a piece of work is done. It runs the API types check, the backend tests (pytest), the frontend tests (type check and Vitest) and the end-to-end tests (Playwright in Chrome), one after the other, and stops with a non-zero exit code if any of them fails. Fix failures until it passes. Do not skip or delete a test to make it pass.

The end-to-end tests compare each screen with a reference image in `e2e/baseline/`. If you change how a screen looks on purpose, run `npm run test:e2e:update`, check the new images, and stage them with the change. Never update them just to make a failing test pass.
