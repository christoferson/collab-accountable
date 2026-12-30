from datetime import datetime

import pytest

from status_app import db


@pytest.fixture
def engine(tmp_path):
    return db.open_database(tmp_path / "status.db")


def test_a_check_keeps_each_address_result_and_time(engine):
    at = datetime(2026, 1, 2, 12, 0)
    with engine.begin() as conn:
        db.insert_check(conn, service_id="a", checked_at=at, ok=False, page_ok=True, page_ms=40, api_ok=False, api_ms=None)
        row = db.latest_check(conn, "a")
    assert (row.checked_at, row.ok, row.page_ok, row.page_ms, row.api_ok, row.api_ms) == (at, False, True, 40, False, None)


def test_an_incident_is_open_until_closed(engine):
    start, end = datetime(2026, 1, 2, 12, 0), datetime(2026, 1, 2, 12, 5)
    with engine.begin() as conn:
        db.insert_incident(conn, "a", start)
        current = db.open_incident(conn, "a")
        assert current.started_at == start
        assert db.open_incident(conn, "b") is None
        db.close_incident(conn, current.id, end)
        assert db.open_incident(conn, "a") is None
        assert db.all_incidents(conn)[0].ended_at == end
