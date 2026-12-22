# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

- `docs/intent.md`: what we're building
- `docs/TECH_STACK.md`: the stack
- `docs/STATUS.md`: what's done so far

Update `docs/STATUS.md` when you finish a piece of work
## Tests

Run `npm test` before you say a piece of work is done. It runs the API types check, the backend tests (pytest), the frontend tests (type check and Vitest) and the end-to-end tests (Playwright in Chrome), one after the other, and stops with a non-zero exit code if any of them fails. Fix failures until it passes. Do not skip or delete a test to make it pass.
