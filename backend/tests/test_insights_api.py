"""The revenue forecast. The tests run as if today were 15 June 2026."""

from fastapi.testclient import TestClient

from backend.tests.conftest import deal_body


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
