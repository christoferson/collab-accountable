"""The company settings, and the number of days they give the going-cold list. Today is 15 June 2026."""

from datetime import timedelta

import pytest
from fastapi.testclient import TestClient

from backend.app import clock
from backend.tests.conftest import NOW, deal_body
from backend.tests.signin import as_person

START = {"company_name": None, "cold_after_days": 21, "changed_by": None, "changed_at": None}


def _read(client: TestClient) -> dict:
    return client.get("/api/settings").json()


def _save(client: TestClient, name: object = "Kite Works", days: object = 10, **headers):
    return client.put("/api/settings", json={"company_name": name, "cold_after_days": days}, **headers)


def test_the_settings_start_with_no_name_and_21_days(client: TestClient) -> None:
    assert _read(client) == START


def test_saving_stores_both_with_who_and_when_and_the_later_save_wins(client: TestClient) -> None:
    first = _save(client)

    assert first.status_code == 200
    assert first.json() == {
        "company_name": "Kite Works",
        "cold_after_days": 10,
        "changed_by": "Pat Doe",
        "changed_at": "2026-06-15T12:00:00Z",
    }
    sam = as_person("sam@example.com", None)
    _save(client, name="Kite Group", days=30, headers=sam)

    assert _read(client) == {
        "company_name": "Kite Group",
        "cold_after_days": 30,
        "changed_by": "sam@example.com",
        "changed_at": "2026-06-15T12:00:00Z",
    }


@pytest.mark.parametrize(
    ("typed", "saved"),
    [
        ("  Kite Works  ", "Kite Works"),
        ("", None),
        ("   ", None),
        (None, None),
        ("x" * 100, "x" * 100),
        ("Kite\x00 Works", "Kite Works"),
        ("\x00 \x00", None),
        ("<b>Kite</b>", "<b>Kite</b>"),
    ],
)
def test_the_name_is_tidied_and_otherwise_kept_as_typed(client: TestClient, typed: str, saved: str) -> None:
    assert _save(client, name=typed).status_code == 200

    assert _read(client)["company_name"] == saved


@pytest.mark.parametrize("days", [1, 365])
def test_the_ends_of_the_range_of_days_are_accepted(client: TestClient, days: int) -> None:
    assert _save(client, days=days).json()["cold_after_days"] == days


@pytest.mark.parametrize(
    ("body", "field", "message"),
    [
        ({"company_name": "x" * 101, "cold_after_days": 10}, "company_name", "Use 100 characters or fewer."),
        ({"company_name": "K", "cold_after_days": 0}, "cold_after_days", "Enter 1 or more."),
        ({"company_name": "K", "cold_after_days": 366}, "cold_after_days", "Enter 365 or less."),
        ({"company_name": "K", "cold_after_days": 1.5}, "cold_after_days", "Enter a whole number."),
        ({"company_name": "K", "cold_after_days": "10"}, "cold_after_days", "Enter a whole number."),
        ({"company_name": "K", "cold_after_days": True}, "cold_after_days", "Enter a whole number."),
        ({"company_name": "K", "cold_after_days": None}, "cold_after_days", "Enter a whole number."),
        ({"company_name": "K"}, "cold_after_days", "This is required."),
        ({"cold_after_days": 10}, "company_name", "This is required."),
    ],
)
def test_a_value_that_breaks_a_rule_changes_nothing(client: TestClient, body: dict, field: str, message: str) -> None:
    refused = client.put("/api/settings", json=body)

    assert refused.status_code == 422
    assert refused.json()["errors"] == {field: message}
    assert _read(client) == START


def test_the_saved_days_decide_which_deals_are_going_cold(
    client: TestClient, organization: dict, monkeypatch: pytest.MonkeyPatch
) -> None:
    for name, days_ago in [("Quiet ten", 10), ("Quiet nine", 9)]:
        monkeypatch.setattr(clock, "now", lambda days_ago=days_ago: NOW - timedelta(days=days_ago))
        client.post("/api/deals", json=deal_body(organization["id"], name=name))
    monkeypatch.setattr(clock, "now", lambda: NOW)
    _save(client, days=10)

    cold = client.get("/api/insights/going-cold").json()

    assert cold["cold_after_days"] == 10
    assert [deal["name"] for deal in cold["deals"]] == ["Quiet ten"]
