from collections.abc import Iterator
from datetime import UTC, date, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app import clock
from backend.app.main import create_app

TODAY = date(2026, 6, 15)
NOW = datetime(2026, 6, 15, 12, 0, tzinfo=UTC)


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch: pytest.MonkeyPatch) -> date:
    """Every test sees the same "today", so none depends on the day it runs."""
    monkeypatch.setattr(clock, "today", lambda: TODAY)
    monkeypatch.setattr(clock, "now", lambda: NOW)
    return TODAY


@pytest.fixture
def database_url(tmp_path: Path) -> str:
    return f"sqlite:///{(tmp_path / 'test.db').as_posix()}"


@pytest.fixture
def client(database_url: str, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    # A new test database starts empty. test_seed.py covers the sample data.
    monkeypatch.setenv("ACCOUNTABLE_SEED", "0")
    # The context manager runs startup, which migrates the temporary database.
    with TestClient(create_app(database_url), base_url="http://127.0.0.1") as test_client:
        yield test_client


@pytest.fixture
def organization(client: TestClient) -> dict:
    return client.post("/api/organizations", json={"name": "Acme Ltd"}).json()


@pytest.fixture
def contact(client: TestClient, organization: dict) -> dict:
    body = {"name": "Ada Lovelace", "organization_id": organization["id"], "status": "lead"}
    return client.post("/api/contacts", json=body).json()


def deal_body(organization_id: int, **overrides) -> dict:
    body = {
        "name": "Big deal",
        "organization_id": organization_id,
        "stage": "new",
        "value": 1000,
        "close_date": "2026-07-01",
    }
    return {**body, **overrides}
