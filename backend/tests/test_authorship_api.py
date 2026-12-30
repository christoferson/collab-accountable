import pytest
from fastapi.testclient import TestClient

from backend.tests.conftest import deal_body
from backend.tests.signin import as_person

DANA = as_person("dana@example.com", "Dana Lee")
SAM = as_person("sam@example.com", None)


def _authors(client: TestClient, path: str) -> tuple[str, str]:
    record = client.get(path).json()
    return record["added_by"], record["changed_by"]


def _organization(client: TestClient) -> int:
    return client.post("/api/organizations", json={"name": "Acme"}, headers=DANA).json()["id"]


def _contact(client: TestClient, organization_id: int) -> int:
    body = {"name": "Ada", "organization_id": organization_id, "status": "lead"}
    return client.post("/api/contacts", json=body, headers=DANA).json()["id"]


def _deal(client: TestClient, organization_id: int, **overrides) -> int:
    body = deal_body(organization_id, **overrides)
    return client.post("/api/deals", json=body, headers=DANA).json()["id"]


@pytest.mark.parametrize("field", ["created_by_id", "updated_by_id", "added_by"])
def test_a_request_naming_the_author_is_refused(client: TestClient, field: str) -> None:
    response = client.post("/api/organizations", json={"name": "Acme", field: 99}, headers=DANA)

    assert response.status_code == 422
    assert client.get("/api/organizations").json() == []


@pytest.mark.parametrize("kind", ["organizations", "contacts", "deals"])
def test_a_new_record_names_one_person_and_an_edit_changes_only_the_last(client: TestClient, kind: str) -> None:
    organization_id = _organization(client)
    ids = {"organizations": lambda: organization_id, "contacts": lambda: _contact(client, organization_id)}
    record_id = ids.get(kind, lambda: _deal(client, organization_id))()
    path = f"/api/{kind}/{record_id}"
    assert _authors(client, path) == ("Dana Lee", "Dana Lee")

    client.patch(path, json={"name": "Renamed"}, headers=SAM)

    assert _authors(client, path) == ("Dana Lee", "sam@example.com")


@pytest.mark.parametrize("stage", ["new", "won"])
def test_moving_a_card_changes_only_that_card(client: TestClient, stage: str) -> None:
    organization_id = _organization(client)
    other = _deal(client, organization_id)
    moved = _deal(client, organization_id)

    client.post(f"/api/deals/{moved}/move", json={"stage": stage, "index": 0 if stage == "won" else 1}, headers=SAM)

    assert _authors(client, f"/api/deals/{moved}") == ("Dana Lee", "sam@example.com")
    assert _authors(client, f"/api/deals/{other}") == ("Dana Lee", "Dana Lee")


def test_the_stage_change_entry_is_added_by_whoever_moved_the_deal(client: TestClient) -> None:
    deal_id = _deal(client, _organization(client))

    client.patch(f"/api/deals/{deal_id}", json={"stage": "won"}, headers=SAM)

    entries = client.get(f"/api/activities?deal_id={deal_id}").json()
    assert [entry["added_by"] for entry in entries] == ["sam@example.com"]


def test_a_deal_whose_main_contact_is_deleted_is_not_counted_as_changed(client: TestClient) -> None:
    organization_id = _organization(client)
    contact_id = _contact(client, organization_id)
    deal_id = _deal(client, organization_id, contact_id=contact_id)

    client.delete(f"/api/contacts/{contact_id}", headers=SAM)

    assert client.get(f"/api/deals/{deal_id}").json()["contact"] is None
    assert _authors(client, f"/api/deals/{deal_id}") == ("Dana Lee", "Dana Lee")


def test_marking_a_follow_up_done_keeps_who_added_it(client: TestClient, database_url: str) -> None:
    from backend.app.db.engine import make_engine
    from backend.app.repositories.activities import ActivityRepository
    from backend.app.services.authors import authors_of

    contact_id = _contact(client, _organization(client))
    body = {"type": "call", "description": "Ring", "contact_id": contact_id, "follow_up_date": "2026-07-01"}
    logged = client.post("/api/activities", json=body, headers=DANA).json()

    done = client.patch(f"/api/activities/{logged['id']}", json={"done": True}, headers=SAM).json()

    assert (logged["added_by"], done["added_by"]) == ("Dana Lee", "Dana Lee")
    # A timeline shows only who added an entry, so who last changed it is read from the database.
    engine = make_engine(database_url)
    with engine.connect() as conn:
        stored = ActivityRepository(conn).get(logged["id"])
        assert authors_of(conn, stored)["changed_by"] == "sam@example.com"
    engine.dispose()
