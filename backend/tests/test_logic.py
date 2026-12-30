import asyncio
from datetime import timedelta

import httpx
import pytest

from status_app import checker, db, sample, uptime
from status_app.config import Service, load_services

SERVICE = Service("a", "A", "http://page.test", "http://api.test/meta")


@pytest.fixture
def engine(tmp_path):
    return db.open_database(tmp_path / "status.db")


def check(handler, timeout=10.0):
    async def go():
        async with httpx.AsyncClient(transport=httpx.MockTransport(handler)) as client:
            return await checker.check_service(client, SERVICE, timeout)

    return asyncio.run(go())


@pytest.mark.parametrize(("api_status", "ok"), [(401, True), (503, False)])
def test_a_check_needs_both_addresses_and_accepts_a_401(api_status, ok):
    result = check(lambda request: httpx.Response(api_status if request.url.host == "api.test" else 200))
    assert result.page_ok and result.ok is ok
    assert result.page_ms is not None and result.api_ms is not None


def test_an_address_that_does_not_answer_in_time_fails():
    async def handler(request):
        if request.url.host == "api.test":
            await asyncio.sleep(1)
        return httpx.Response(200)

    result = check(handler, timeout=0.05)
    assert (result.page_ok, result.api_ok, result.api_ms) == (True, False, None)
    assert checker.TIMEOUT_SECONDS == 10


def test_a_refused_connection_fails():
    def handler(request):
        raise httpx.ConnectError("refused")

    assert not check(handler).ok


def test_a_slow_service_does_not_delay_another(engine, monkeypatch):
    async def fake_check(client, service):
        if service.id == "slow":
            await asyncio.sleep(10)
        return checker.Result(db.utc_now(), True, 1, True, 1)

    monkeypatch.setattr(checker, "check_service", fake_check)
    services = [Service(name, name, "http://x", "http://x") for name in ("slow", "fast")]

    async def go():
        with pytest.raises(TimeoutError):
            async with asyncio.timeout(0.5):
                await checker.run_scheduler(engine, services, 0.05)

    asyncio.run(go())
    with engine.connect() as conn:
        assert db.latest_check(conn, "fast") is not None
        assert db.latest_check(conn, "slow") is None


def test_first_failure_opens_one_incident_and_next_success_closes_it(engine):
    start = db.utc_now()
    for minute, ok in enumerate([True, False, False, True]):
        checker.record_result(engine, "a", checker.Result(start + timedelta(minutes=minute), ok, 1, ok, 1))
    with engine.connect() as conn:
        [incident] = db.all_incidents(conn)
    assert (incident.started_at, incident.ended_at) == (start + timedelta(minutes=1), start + timedelta(minutes=3))


def test_uptime_is_successful_over_made_and_empty_days_are_no_data(engine):
    now = db.utc_now()
    for ok in (True, True, True, False):
        checker.record_result(engine, "a", checker.Result(now, ok, 1, ok, 1))
    with engine.connect() as conn:
        days = uptime.daily_uptime(conn, "a", now)
    assert len(days) == 90
    assert days[-1]["date"] == uptime.local_date(now).isoformat()
    assert (days[-1]["uptime"], days[-1]["state"]) == (0.75, "down")
    assert (days[0]["uptime"], days[0]["state"]) == (None, "no_data")
    assert [uptime.day_state(s, 100) for s in (100, 95, 94)] == ["operational", "degraded", "down"]


def test_sample_history_covers_90_days_and_incidents_match_the_bars(engine):
    now = db.utc_now()
    sample.fill(engine, [SERVICE], now)
    with engine.connect() as conn:
        days = uptime.daily_uptime(conn, "a", now)
        incidents = db.all_incidents(conn)
    assert all(day["checks"] > 0 for day in days[:-1])
    bad_days = {day["date"] for day in days if day["successful"] < day["checks"]}
    assert bad_days == {uptime.local_date(incident.started_at).isoformat() for incident in incidents}
    assert {day["state"] for day in days} >= {"operational", "degraded", "down"}
    assert all(incident.ended_at for incident in incidents)


def test_adding_a_service_is_a_configuration_change(tmp_path):
    path = tmp_path / "services.json"
    entry = '{"id": "%s", "name": "n", "page_url": "http://p", "api_url": "http://a"}'
    path.write_text(f"[{entry % 'one'}, {entry % 'two'}]", encoding="utf-8")
    assert [service.id for service in load_services(path)] == ["one", "two"]
    path.write_text(f"[{entry % 'one'}, {entry % 'one'}]", encoding="utf-8")
    with pytest.raises(ValueError):
        load_services(path)
