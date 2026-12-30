"""The revenue forecast and the deals going cold. The tests run as if today were 15 June 2026."""

from datetime import UTC, datetime, timedelta, timezone

import pytest
from fastapi.testclient import TestClient

from backend.app import clock
from backend.tests.conftest import TODAY, deal_body


def _add(client: TestClient, organization: dict, name: str, close_date: str, **overrides) -> dict:
    body = deal_body(organization["id"], name=name, close_date=close_date, **overrides)
    return client.post("/api/deals", json=body).json()


def _forecast(client: TestClient) -> dict:
    return client.get("/api/insights/forecast").json()


def _names(group: dict) -> list[str]:
    return [deal["name"] for deal in group["deals"]]


def test_each_open_deal_is_late_in_one_of_six_months_or_later(client: TestClient, organization: dict) -> None:
    for name, close_date in [
        ("Yesterday", "2026-06-14"),
        ("Today", "2026-06-15"),
        ("Last day shown", "2026-11-30"),
        ("First day after", "2026-12-01"),
    ]:
        _add(client, organization, name, close_date)

    forecast = _forecast(client)

    assert _names(forecast["late"]) == ["Yesterday"]
    assert [month["month"] for month in forecast["months"]] == [f"2026-{number:02}" for number in range(6, 12)]
    assert [_names(month) for month in forecast["months"]] == [["Today"], [], [], [], [], ["Last day shown"]]
    assert _names(forecast["later"]) == ["First day after"]
    assert forecast["months"][1]["expected_revenue"] == 0


def test_won_and_lost_deals_are_left_out(client: TestClient, organization: dict) -> None:
    _add(client, organization, "Won", "2026-07-01", stage="won")
    _add(client, organization, "Lost", "2026-07-01", stage="lost")

    forecast = _forecast(client)

    assert forecast["total"] == 0
    assert all(group["deals"] == [] for group in [forecast["late"], forecast["later"], *forecast["months"]])


def test_a_deal_carries_what_the_table_shows(client: TestClient, organization: dict) -> None:
    deal = _add(client, organization, "Fleet", "2026-07-03", stage="proposal", value=48000, probability=45)

    month = _forecast(client)["months"][1]

    assert month["expected_revenue"] == 21600
    assert month["deals"] == [
        {
            "id": deal["id"],
            "name": "Fleet",
            "organization_name": "Acme Ltd",
            "stage": "proposal",
            "value": 48000,
            "probability": 45,
            "close_date": "2026-07-03",
        }
    ]


def test_the_parts_add_up_to_the_dashboards_expected_revenue(client: TestClient, organization: dict) -> None:
    # Each is worth half a dollar: rounded one by one they would make 3, and together they make 1.5, which is 2.
    for close_date in ("2026-06-01", "2026-07-01", "2027-01-01"):
        _add(client, organization, close_date, close_date, value=10, probability=5)

    forecast = _forecast(client)
    parts = [forecast["late"], *forecast["months"], forecast["later"]]

    dashboard = client.get("/api/dashboard").json()["summary"]["expected_revenue"]
    assert forecast["total"] == dashboard == 2
    assert sum(part["expected_revenue"] for part in parts) == 2
    assert forecast["six_months"] == sum(month["expected_revenue"] for month in forecast["months"])


def test_each_figure_is_the_expected_revenue_of_its_own_deals(client: TestClient, organization: dict) -> None:
    for name, close_date, value in [
        ("Zebra", "2026-07-20", 1000),
        ("Old", "2026-06-01", 2000),
        ("Apple", "2026-07-20", 4000),
        ("Early", "2026-07-02", 8000),
        ("Far", "2027-03-01", 16000),
    ]:
        _add(client, organization, name, close_date, value=value, probability=50)

    forecast = _forecast(client)

    assert forecast["late"]["expected_revenue"] == 1000
    assert forecast["six_months"] == 6500
    assert forecast["later"]["expected_revenue"] == 8000
    assert forecast["total"] == 15500
    # By close date, then by name.
    assert _names(forecast["months"][1]) == ["Early", "Apple", "Zebra"]


def _log(client: TestClient, record: dict, days_ago: int, kind: str = "call", on: str = "deal_id") -> None:
    body = {
        "type": kind,
        on: record["id"],
        "description": "x",
        "occurred_at": f"{TODAY - timedelta(days=days_ago)}T12:00:00Z",
    }
    assert client.post("/api/activities", json=body).is_success


def _cold(client: TestClient) -> list[dict]:
    return client.get("/api/insights/going-cold").json()["deals"]


def test_a_deal_goes_cold_after_21_days_without_activity(client: TestClient, organization: dict) -> None:
    for name, days_ago in [("Twenty", 20), ("Twenty one", 21)]:
        _log(client, _add(client, organization, name, "2026-07-01"), days_ago)

    assert [(deal["name"], deal["days_quiet"]) for deal in _cold(client)] == [("Twenty one", 21)]


def test_only_the_latest_activity_counts(client: TestClient, organization: dict) -> None:
    deal = _add(client, organization, "Warmed", "2026-07-01")
    _log(client, deal, 40)
    _log(client, deal, 2, kind="note")

    assert _cold(client) == []


def test_a_call_to_the_contact_does_not_warm_the_deal(client: TestClient, organization: dict, contact: dict) -> None:
    deal = _add(client, organization, "Quiet", "2026-07-01", contact_id=contact["id"])
    _log(client, deal, 30)
    _log(client, contact, 1, on="contact_id")

    assert [row["name"] for row in _cold(client)] == ["Quiet"]


def test_a_deal_with_no_activity_counts_from_the_day_it_was_added(
    client: TestClient, organization: dict, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(clock, "now", lambda: datetime(2026, 5, 1, 12, tzinfo=UTC))
    _add(client, organization, "Old and untouched", "2026-07-01")
    monkeypatch.setattr(clock, "now", lambda: datetime(2026, 6, 10, 12, tzinfo=UTC))
    _add(client, organization, "New", "2026-07-01")

    assert [(deal["name"], deal["days_quiet"]) for deal in _cold(client)] == [("Old and untouched", 45)]


def test_closed_deals_are_never_going_cold(client: TestClient, organization: dict) -> None:
    for stage in ("won", "lost"):
        _log(client, _add(client, organization, stage, "2026-07-01", stage=stage), 60)

    assert _cold(client) == []


def test_the_most_expected_revenue_comes_first_then_the_longest_quiet(client: TestClient, organization: dict) -> None:
    for name, value, days_ago in [("Small", 1000, 50), ("Big", 9000, 22), ("Small but older", 1000, 60)]:
        _log(client, _add(client, organization, name, "2026-07-01", value=value, probability=50), days_ago)

    assert [(deal["name"], deal["expected_revenue"]) for deal in _cold(client)] == [
        ("Big", 4500),
        ("Small but older", 500),
        ("Small", 500),
    ]


def test_an_activity_dated_on_a_later_day_does_not_count(client: TestClient, organization: dict) -> None:
    deal = _add(client, organization, "Meeting next year", "2026-07-01")
    _log(client, deal, 30)
    _log(client, deal, -365)

    assert [(row["name"], row["days_quiet"]) for row in _cold(client)] == [("Meeting next year", 30)]


def test_days_are_counted_on_the_local_calendar(
    client: TestClient, organization: dict, monkeypatch: pytest.MonkeyPatch
) -> None:
    japan = timezone(timedelta(hours=9))
    monkeypatch.setattr(clock, "local_date", lambda moment: moment.astimezone(japan).date())
    deal = _add(client, organization, "Called in the morning", "2026-07-01")
    # 23:00 UTC on 25 May is 08:00 on 26 May in Japan: 20 days before 15 June, not 21.
    body = {"type": "call", "deal_id": deal["id"], "description": "x", "occurred_at": "2026-05-25T23:00:00Z"}
    assert client.post("/api/activities", json=body).is_success

    assert _cold(client) == []


def test_a_planned_follow_up_does_not_keep_a_deal_off_the_list(client: TestClient, organization: dict) -> None:
    deal = _add(client, organization, "Waiting", "2026-07-01")
    body = {
        "type": "call",
        "deal_id": deal["id"],
        "description": "x",
        "occurred_at": "2026-05-01T12:00:00Z",
        "follow_up_date": "2026-07-01",
    }
    assert client.post("/api/activities", json=body).is_success

    assert [row["name"] for row in _cold(client)] == ["Waiting"]


def test_a_change_of_stage_counts_as_activity(client: TestClient, organization: dict) -> None:
    deal = _add(client, organization, "Moved", "2026-07-01")
    _log(client, deal, 40)
    assert client.post(f"/api/deals/{deal['id']}/move", json={"stage": "proposal", "index": 0}).is_success

    assert _cold(client) == []
