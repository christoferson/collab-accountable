from collections import Counter
from datetime import date

from fastapi.testclient import TestClient
from sqlalchemy import func, select

from backend.app.db.migrate import upgrade_to_head
from backend.app.db.engine import make_engine
from backend.app.db.tables import deals
from backend.app.main import create_app
from backend.app.seed.data import seed_database
from backend.tests.conftest import TODAY


def _seeded(database_url: str, today: date = TODAY) -> TestClient:
    upgrade_to_head(database_url)
    engine = make_engine(database_url)
    with engine.begin() as conn:
        seed_database(conn, today)
    engine.dispose()
    return TestClient(create_app(database_url))


def test_a_new_database_is_filled_with_sample_data(database_url: str) -> None:
    with TestClient(create_app(database_url)) as client:  # seeding is on by default
        assert len(client.get("/api/organizations").json()) == 8


def test_an_existing_database_is_not_reseeded(database_url: str) -> None:
    with TestClient(create_app(database_url)) as first:
        first.delete("/api/organizations/1")
    with TestClient(create_app(database_url)) as second:
        assert len(second.get("/api/organizations").json()) == 7


def test_the_sample_data_has_the_agreed_shape(database_url: str) -> None:
    with _seeded(database_url) as client:
        orgs = client.get("/api/organizations").json()
        contacts = client.get("/api/contacts").json()
        rows = client.get("/api/deals").json()

    assert len(orgs) == 8
    assert len({o["industry"] for o in orgs}) == 8
    assert len(contacts) == 20
    assert Counter(c["status"] for c in contacts) == {"lead": 6, "qualified": 7, "customer": 7}
    assert len(rows) == 31
    assert Counter(d["stage"] for d in rows) == {
        "new": 4, "qualified": 4, "proposal": 4, "negotiation": 3, "won": 12, "lost": 4,
    }


def test_won_deals_cover_every_one_of_the_last_six_months(database_url: str) -> None:
    with _seeded(database_url) as client:
        rows = client.get("/api/deals").json()

    months = {(2026, m) for m in range(1, 7)}
    won = {(int(d["close_date"][:4]), int(d["close_date"][5:7])) for d in rows if d["stage"] == "won"}
    assert won == months
    assert all(d["close_date"] <= TODAY.isoformat() for d in rows if d["stage"] in ("won", "lost"))


def test_three_open_deals_are_late_and_the_rest_are_not(database_url: str) -> None:
    with _seeded(database_url) as client:
        rows = client.get("/api/deals").json()

    late = [d for d in rows if d["stage"] not in ("won", "lost") and d["close_date"] < TODAY.isoformat()]
    assert len(late) == 3
    open_dates = [d["close_date"] for d in rows if d["stage"] not in ("won", "lost")]
    assert max(open_dates) <= "2026-09-15"


def test_every_deal_contact_works_at_the_deals_organization(database_url: str) -> None:
    with _seeded(database_url) as client:
        people = {c["id"]: c["organization_id"] for c in client.get("/api/contacts").json()}
        rows = client.get("/api/deals").json()

    assert all(people[d["contact_id"]] == d["organization_id"] for d in rows if d["contact_id"])


def test_each_column_is_numbered_from_the_top_with_no_gaps(database_url: str) -> None:
    with _seeded(database_url) as client:
        rows = client.get("/api/deals").json()

    for stage in {d["stage"] for d in rows}:
        assert [d["position"] for d in rows if d["stage"] == stage] == list(range(len([d for d in rows if d["stage"] == stage])))


def test_seeding_works_early_in_a_month_and_in_january(database_url: str) -> None:
    with _seeded(database_url, date(2027, 1, 1)) as client:
        rows = client.get("/api/deals").json()

    assert len(rows) == 31
    assert all(d["close_date"] <= "2027-01-01" for d in rows if d["stage"] in ("won", "lost"))
    months = {d["close_date"][:7] for d in rows if d["stage"] == "won"}
    assert months == {"2027-01", "2026-12", "2026-11", "2026-10", "2026-09", "2026-08"}


def test_seeding_again_replaces_the_data(database_url: str) -> None:
    with _seeded(database_url) as client:
        client.post("/api/organizations", json={"name": "Extra"})
    with _seeded(database_url) as client:
        assert len(client.get("/api/organizations").json()) == 8
