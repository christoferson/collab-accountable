# Unit Test Instructions

## Setup

- Backend: pytest, declared in the root `pyproject.toml`; tests in `backend/tests/`.
- Frontend: Vitest with jsdom and Testing Library in the `frontend` workspace; tests in `frontend/src/`.

## Run

Both commands run from the workspace root.

```bash
uv run pytest backend/tests
npm run test --workspace frontend
```

## Coverage

No line-coverage floor for this scope. One test per requirement, at least one happy path per component.

## Mocking and Test Data

Backend tests use a temporary SQLite file and a stubbed HTTP transport, never the running Accountable. Frontend tests stub the API responses.
