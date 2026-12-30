import asyncio
from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from status_app import checker, db, main, seed


@pytest.fixture
def database(tmp_path, monkeypatch):
    path = tmp_path / "status.db"
    monkeypatch.setenv("STATUS_DB", str(path))

    async def idle(*args):
        await asyncio.Event().wait()

    monkeypatch.setattr(checker, "run_scheduler", idle)
    return path


def test_a_new_database_is_served_with_sample_history(database):
    with TestClient(main.app) as client:
        report = client.get("/api/status").json()
    [service] = report["services"]
    assert service["name"] == "Accountable"
    assert service["status"] == "operational"
    assert len(service["days"]) == 90
    assert len(service["response_times"]) == 168
    assert service["response_times"][-2]["page_ms"] > 0


def test_incidents_are_newest_first_and_show_ongoing_ones(database):
    with TestClient(main.app) as client:
        started = db.utc_now() - timedelta(minutes=2)
        with main.app.state.engine.begin() as conn:
            db.insert_incident(conn, "accountable", started)
        incidents = client.get("/api/status").json()["incidents"]
    assert incidents[0]["ended_at"] is None
    assert incidents[0]["service_name"] == "Accountable"
    assert 120 <= incidents[0]["duration_seconds"] < 180
    starts = [incident["started_at"] for incident in incidents]
    assert starts == sorted(starts, reverse=True)


def test_seed_resets_only_after_a_yes(database, monkeypatch):
    engine = db.open_database(database)
    with engine.begin() as conn:
        db.insert_incident(conn, "accountable", db.utc_now())

    monkeypatch.setattr("builtins.input", lambda prompt: "n")
    seed.main([])
    with engine.connect() as conn:
        assert len(db.all_incidents(conn)) == 1

    monkeypatch.setattr("builtins.input", lambda prompt: "y")
    seed.main([])
    with engine.connect() as conn:
        assert all(incident.ended_at for incident in db.all_incidents(conn))
        assert db.latest_check(conn, "accountable") is not None
    engine.dispose()
