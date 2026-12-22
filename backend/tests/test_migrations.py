from datetime import date, datetime
from pathlib import Path

import pytest
from sqlalchemy import create_engine, inspect, insert
from sqlalchemy.exc import IntegrityError

from backend.app.db.engine import make_engine
from backend.app.db.migrate import is_new_database, upgrade_to_head
from backend.app.db.tables import activities, contacts, deals, organizations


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
        base = {"name": "d", "organization_id": 1, "stage": "new", "value": 1, "probability": 5,
                "close_date": date(2026, 1, 1), "position": 0, "created_at": now}
        for bad in ({"stage": "maybe"}, {"probability": 101}, {"value": -1}):
            with pytest.raises(IntegrityError):
                with conn.begin_nested():
                    conn.execute(insert(deals).values(**{**base, **bad}))
        for parents in ({}, {"contact_id": 1, "deal_id": 1}):
            with pytest.raises(IntegrityError):
                with conn.begin_nested():
                    conn.execute(
                        insert(activities).values(type="note", description="x", occurred_at=now, **parents)
                    )


def test_foreign_keys_are_enforced(tmp_path: Path) -> None:
    url = f"sqlite:///{(tmp_path / 'fk.db').as_posix()}"
    upgrade_to_head(url)
    with _connect(url) as conn:
        with pytest.raises(IntegrityError):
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
