import shutil
from collections.abc import Iterator
from datetime import UTC, date, datetime
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app import clock
from backend.app.db.engine import make_engine
from backend.app.db.migrate import upgrade_to_head
from backend.app.seed.data import seed_database
from backend.tests.signin import app_client

TODAY = date(2026, 6, 15)
NOW = datetime(2026, 6, 15, 12, 0, tzinfo=UTC)


@pytest.fixture(autouse=True)
def fixed_today(monkeypatch: pytest.MonkeyPatch) -> date:
    """Every test sees the same "today", so none depends on the day it runs."""
    monkeypatch.setattr(clock, "today", lambda: TODAY)
    monkeypatch.setattr(clock, "now", lambda: NOW)
    return TODAY


@pytest.fixture(autouse=True)
def no_settings_from_outside(monkeypatch: pytest.MonkeyPatch) -> None:
    """Settings in the shell that runs the tests can't point them at Supabase or open the test sign-in."""
    for name in (
        "DATABASE_URL",
        "SUPABASE_URL",
        "SUPABASE_PUBLISHABLE_KEY",
        "ACCOUNTABLE_TEST_SIGN_IN",
        "ACCOUNTABLE_HOST",
        "ACCOUNTABLE_PORT",
        "ACCOUNTABLE_SERVE_APP",
        "PORT",
        "RENDER_EXTERNAL_HOSTNAME",
        "OPENROUTER_API_KEY",
        "OPENROUTER_MODEL",
        "ACCOUNTABLE_OPENROUTER_URL",
    ):
        monkeypatch.delenv(name, raising=False)


def sqlite_url(path: Path) -> str:
    return f"sqlite:///{path.as_posix()}"


# Migrating and seeding take most of a second, so each is done once and every test gets its own copy of the file.
# test_migrations.py and the first-start tests in test_seed.py build theirs from nothing.
@pytest.fixture(scope="session")
def migrated_file(tmp_path_factory: pytest.TempPathFactory) -> Path:
    path = tmp_path_factory.mktemp("template") / "migrated.db"
    upgrade_to_head(sqlite_url(path))
    return path


@pytest.fixture(scope="session")
def seeded_file(migrated_file: Path) -> Path:
    path = migrated_file.with_name("seeded.db")
    shutil.copy(migrated_file, path)
    engine = make_engine(sqlite_url(path))
    with pytest.MonkeyPatch.context() as patch, engine.begin() as conn:
        patch.setattr(clock, "today", lambda: TODAY)
        patch.setattr(clock, "now", lambda: NOW)
        seed_database(conn, TODAY)
    engine.dispose()
    return path


@pytest.fixture
def database_url(tmp_path: Path) -> str:
    return sqlite_url(tmp_path / "test.db")


@pytest.fixture
def client(
    database_url: str, tmp_path: Path, migrated_file: Path, monkeypatch: pytest.MonkeyPatch
) -> Iterator[TestClient]:
    # A new test database starts empty. test_seed.py covers the sample data.
    monkeypatch.setenv("ACCOUNTABLE_SEED", "0")
    shutil.copy(migrated_file, tmp_path / "test.db")
    # The context manager runs startup.
    with app_client(database_url) as test_client:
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
