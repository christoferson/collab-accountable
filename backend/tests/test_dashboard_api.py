from fastapi.testclient import TestClient

from backend.tests.conftest import deal_body

# "Today" in the tests is 2026-06-15, so the six months shown are January to June 2026.


def _deal(client: TestClient, org_id: int, name: str, stage: str, value: int, close: str, **extra) -> dict:
    return client.post(
        "/api/deals", json=deal_body(org_id, name=name, stage=stage, value=value, close_date=close, **extra)
    ).json()


def _known_deals(client: TestClient, org_id: int) -> None:
    _deal(client, org_id, "late new", "new", 10_000, "2026-06-01")  # 5 percent
    _deal(client, org_id, "proposal", "proposal", 20_000, "2026-08-01")  # 45 percent
    _deal(client, org_id, "won now", "won", 5_000, "2026-06-02")
    _deal(client, org_id, "won may", "won", 3_000, "2026-05-31")
    _deal(client, org_id, "won last year", "won", 7_000, "2025-12-31")
    _deal(client, org_id, "lost", "lost", 4_000, "2026-06-03")


def test_an_empty_database_gives_zeros_and_six_months(client: TestClient) -> None:
    data = client.get("/api/dashboard").json()

    assert data["summary"] == {
        "open_pipeline_value": 0,
        "expected_revenue": 0,
        "revenue_won_this_month": 0,
        "overdue_follow_ups": 0,
    }
    assert [m["month"] for m in data["months"]] == ["2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06"]
    assert all(m["revenue_won"] == 0 and m["deals_won"] == 0 for m in data["months"])
    assert [f["value"] for f in data["funnel"]] == [0, 0, 0, 0, 0]
    assert data["follow_ups"] == [] and data["recent_activity"] == []


def test_the_summary_matches_a_known_data_set(client: TestClient, organization: dict) -> None:
    _known_deals(client, organization["id"])

    summary = client.get("/api/dashboard").json()["summary"]

    assert summary["open_pipeline_value"] == 30_000
    # (10,000 x 5 + 20,000 x 45) / 100 = 500 + 9,000
    assert summary["expected_revenue"] == 9_500
    assert summary["revenue_won_this_month"] == 5_000


def test_expected_revenue_rounds_once_at_the_end(client: TestClient, organization: dict) -> None:
    for name in "abcd":
        _deal(client, organization["id"], name, "new", 10, "2026-07-01")  # 10 x 5 percent is 0.5 each

    assert client.get("/api/dashboard").json()["summary"]["expected_revenue"] == 2


def test_months_cover_the_last_six_and_use_the_close_date(client: TestClient, organization: dict) -> None:
    _known_deals(client, organization["id"])
    _deal(client, organization["id"], "won may too", "won", 1_000, "2026-05-01")

    months = {m["month"]: m for m in client.get("/api/dashboard").json()["months"]}

    assert (months["2026-06"]["revenue_won"], months["2026-06"]["deals_won"]) == (5_000, 1)
    assert (months["2026-05"]["revenue_won"], months["2026-05"]["deals_won"]) == (4_000, 2)
    assert months["2026-04"]["deals_won"] == 0
    assert "2025-12" not in months


def test_months_cross_a_year_boundary(client: TestClient, organization: dict, monkeypatch) -> None:
    from datetime import date

    from backend.app import clock

    monkeypatch.setattr(clock, "today", lambda: date(2027, 2, 3))
    _deal(client, organization["id"], "won", "won", 100, "2026-09-10")

    months = client.get("/api/dashboard").json()["months"]

    assert [m["month"] for m in months] == ["2026-09", "2026-10", "2026-11", "2026-12", "2027-01", "2027-02"]
    assert months[0]["revenue_won"] == 100


def test_the_funnel_counts_each_stage_and_everything_after_it_but_not_lost(
    client: TestClient, organization: dict
) -> None:
    _known_deals(client, organization["id"])

    funnel = client.get("/api/dashboard").json()["funnel"]

    assert [(f["stage"], f["value"]) for f in funnel] == [
        ("new", 45_000),
        ("qualified", 35_000),
        ("proposal", 35_000),
        ("negotiation", 15_000),
        ("won", 15_000),
    ]


def test_follow_ups_list_overdue_first_then_the_next_14_days(client: TestClient, contact: dict) -> None:
    def log(text: str, follow_up: str, **extra) -> dict:
        body = {
            "type": "call",
            "description": text,
            "contact_id": contact["id"],
            "occurred_at": "2026-06-01T09:00:00Z",
            "follow_up_date": follow_up,
            **extra,
        }
        return client.post("/api/activities", json=body).json()

    log("due in 14 days", "2026-06-29")
    log("too far out", "2026-06-30")
    log("overdue a lot", "2026-06-03")
    log("due today", "2026-06-15")
    log("overdue a little", "2026-06-12")
    finished = log("overdue but done", "2026-06-05")
    client.patch(f"/api/activities/{finished['id']}", json={"done": True})

    data = client.get("/api/dashboard").json()

    assert [f["description"] for f in data["follow_ups"]] == [
        "overdue a lot",
        "overdue a little",
        "due today",
        "due in 14 days",
    ]
    assert [f["overdue"] for f in data["follow_ups"]] == [True, True, False, False]
    assert data["summary"]["overdue_follow_ups"] == 2


def test_marking_a_follow_up_done_removes_it_and_lowers_the_count(client: TestClient, contact: dict) -> None:
    body = {
        "type": "call",
        "description": "x",
        "contact_id": contact["id"],
        "occurred_at": "2026-06-01T09:00:00Z",
        "follow_up_date": "2026-06-10",
    }
    activity = client.post("/api/activities", json=body).json()
    assert client.get("/api/dashboard").json()["summary"]["overdue_follow_ups"] == 1

    client.patch(f"/api/activities/{activity['id']}", json={"done": True})

    data = client.get("/api/dashboard").json()
    assert data["summary"]["overdue_follow_ups"] == 0
    assert data["follow_ups"] == []


def test_recent_activity_is_the_latest_ten_with_names(client: TestClient, organization: dict, contact: dict) -> None:
    deal = _deal(client, organization["id"], "Named deal", "new", 1, "2026-07-01")
    for day in range(1, 13):
        client.post(
            "/api/activities",
            json={
                "type": "note",
                "description": f"day {day}",
                "contact_id": contact["id"],
                "occurred_at": f"2026-06-{day:02d}T09:00:00Z",
            },
        )
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "qualified", "index": 0})

    recent = client.get("/api/dashboard").json()["recent_activity"]

    assert len(recent) == 10
    assert recent[0]["description"] == "Moved from New to Qualified"  # logged at "now", the newest
    assert recent[0]["deal_name"] == "Named deal"
    assert recent[1]["description"] == "day 12" and recent[1]["contact_name"] == "Ada Lovelace"
    assert recent[-1]["description"] == "day 4"


def test_figures_change_the_next_time_the_dashboard_loads(client: TestClient, organization: dict) -> None:
    deal = _deal(client, organization["id"], "soon won", "negotiation", 8_000, "2026-07-01")
    before = client.get("/api/dashboard").json()["summary"]

    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "won", "index": 0})

    after = client.get("/api/dashboard").json()["summary"]
    assert (before["open_pipeline_value"], before["revenue_won_this_month"]) == (8_000, 0)
    assert (after["open_pipeline_value"], after["revenue_won_this_month"]) == (0, 8_000)
