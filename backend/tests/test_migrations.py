from datetime import date, datetime
from io import StringIO
from pathlib import Path

import pytest
from alembic import command
from sqlalchemy import create_engine, event, insert, inspect
from sqlalchemy.engine import Engine
from sqlalchemy.exc import IntegrityError

from backend.app.db import migrate
from backend.app.db.engine import make_engine, normalize_url
from backend.app.db.migrate import MigrationFailed, backup_path, has_pending_migration, is_new_database, upgrade_to_head
from backend.app.db.tables import activities, contacts, deals, metadata, organizations
from backend.tests.signin import app_client


def test_a_missing_database_is_new(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'fresh.db').as_posix()}"

    assert is_new_database(url) is True


def test_upgrading_a_new_database_creates_every_table(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'fresh.db').as_posix()}"

    upgrade_to_head(url)

    engine = create_engine(url)
    try:
        assert set(inspect(engine).get_table_names()) == {
            "alembic_version",
            "organizations",
            "contacts",
            "deals",
            "activities",
            "users",
            "settings",
        }
    finally:
        engine.dispose()
    assert is_new_database(url) is False


def _connect(url: str):
    return make_engine(url).begin()


def test_the_database_refuses_values_the_rules_forbid(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'rules.db').as_posix()}"
    upgrade_to_head(url)
    now = datetime(2026, 1, 1)
    with _connect(url) as conn:
        conn.execute(insert(organizations).values(name="Org", created_at=now))
        base = {
            "name": "d",
            "organization_id": 1,
            "stage": "new",
            "value": 1,
            "probability": 5,
            "close_date": date(2026, 1, 1),
            "position": 0,
            "created_at": now,
        }
        for bad in ({"stage": "maybe"}, {"probability": 101}, {"value": -1}):
            with pytest.raises(IntegrityError), conn.begin_nested():
                conn.execute(insert(deals).values(**{**base, **bad}))
        for parents in ({}, {"contact_id": 1, "deal_id": 1}):
            with pytest.raises(IntegrityError), conn.begin_nested():
                conn.execute(insert(activities).values(type="note", description="x", occurred_at=now, **parents))


def test_foreign_keys_are_enforced(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'fk.db').as_posix()}"
    upgrade_to_head(url)
    with _connect(url) as conn, pytest.raises(IntegrityError):
        conn.execute(
            insert(contacts).values(name="x", status="lead", organization_id=99, created_at=datetime(2026, 1, 1))
        )


def test_a_version_table_with_no_migration_recorded_is_still_new(tmp_path: Path) -> None:
    # What Phase 0 left behind: the version table, with nothing applied.
    url = f"sqlite:///{(tmp_path / 'phase0.db').as_posix()}"
    engine = create_engine(url)
    with engine.begin() as conn:
        conn.exec_driver_sql("CREATE TABLE alembic_version (version_num VARCHAR(32) NOT NULL)")
    engine.dispose()

    assert is_new_database(url) is True


# ---- the backup taken before a pending migration


def _database_one_migration_behind(tmp_path: Path) -> tuple[str, Path]:
    """A migrated database whose recorded version is not the newest, as one made by an older release would be."""
    file = tmp_path / "old.db"
    url = f"sqlite:///{file.as_posix()}"
    upgrade_to_head(url)
    engine = create_engine(url)
    with engine.begin() as conn:
        conn.exec_driver_sql("UPDATE alembic_version SET version_num = 'older_release'")
    engine.dispose()
    return url, file


def test_no_backup_is_made_for_a_new_database(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'fresh.db').as_posix()}"

    upgrade_to_head(url)

    assert not backup_path(tmp_path / "fresh.db").exists()


def test_no_backup_is_made_when_nothing_is_pending(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'current.db').as_posix()}"
    upgrade_to_head(url)

    upgrade_to_head(url)

    assert has_pending_migration(url) is False
    assert not backup_path(tmp_path / "current.db").exists()


def test_a_pending_migration_copies_the_file_first(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    url, file = _database_one_migration_behind(tmp_path)
    assert has_pending_migration(url) is True
    original = file.read_bytes()
    monkeypatch.setattr(migrate.command, "upgrade", lambda *_: None)

    upgrade_to_head(url)

    assert backup_path(file).read_bytes() == original


def test_a_failed_migration_stops_with_a_plain_message_and_keeps_the_backup(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    url, file = _database_one_migration_behind(tmp_path)
    original = file.read_bytes()

    def fail(*_args: object) -> None:
        raise RuntimeError("table deals is broken")

    monkeypatch.setattr(migrate.command, "upgrade", fail)

    with pytest.raises(MigrationFailed) as raised:
        upgrade_to_head(url)

    assert "old.db.bak" in str(raised.value)
    assert "restore" in str(raised.value)
    assert backup_path(file).read_bytes() == original


# ---- rows from before sign-in, row-level security and Supabase's address


def test_upgrading_from_the_first_version_keeps_the_rows_and_shows_their_author_as_unknown(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'v1.db').as_posix()}"
    command.upgrade(migrate.alembic_config(url), "0001")
    engine = create_engine(url)
    with engine.begin() as conn:
        conn.exec_driver_sql("INSERT INTO organizations (name, created_at) VALUES ('Old Co', '2026-01-01 00:00:00')")
    engine.dispose()

    with app_client(url) as client:
        found = client.get("/api/organizations/1").json()

    assert (found["name"], found["added_by"], found["changed_by"]) == ("Old Co", "Unknown", "Unknown")


def test_postgres_gets_row_level_security_on_every_table() -> None:
    # Written out without a database to run against.
    config = migrate.alembic_config("postgresql://someone:secret@db.invalid/postgres")
    config.output_buffer = StringIO()

    command.upgrade(config, "head", sql=True)

    script = config.output_buffer.getvalue()
    for table in [*metadata.tables, "alembic_version"]:
        assert f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY;" in script


def test_sqlite_gets_no_row_level_security(tmp_path: Path) -> None:
    statements: list[str] = []

    def record(_conn, _cursor, statement, *_rest) -> None:
        statements.append(statement)

    event.listen(Engine, "before_cursor_execute", record)
    try:
        upgrade_to_head(f"sqlite:///{(tmp_path / 'fresh.db').as_posix()}")
    finally:
        event.remove(Engine, "before_cursor_execute", record)

    assert any("CREATE TABLE users" in statement for statement in statements)
    assert not any("ROW LEVEL SECURITY" in statement for statement in statements)


@pytest.mark.parametrize("scheme", ["postgresql://", "postgres://", "postgresql+psycopg://"])
def test_a_postgres_address_is_opened_with_psycopg(scheme: str) -> None:
    engine = make_engine(f"{scheme}someone:secret@db.invalid:5432/postgres")

    assert engine.dialect.driver == "psycopg"


def test_a_sqlite_address_is_left_alone() -> None:
    assert normalize_url("sqlite:///data/x.db") == "sqlite:///data/x.db"
