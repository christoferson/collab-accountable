from fastapi.testclient import TestClient

from backend.app.db.engine import make_engine
from backend.tests.conftest import deal_body


def test_create_then_read_back(client: TestClient) -> None:
    created = client.post("/api/organizations", json={"name": "  Acme Ltd ", "website": "", "industry": "Software"})

    assert created.status_code == 201
    body = created.json()
    assert body["name"] == "Acme Ltd"
    assert body["website"] is None
    assert body["created_at"].endswith("Z")
    assert client.get(f"/api/organizations/{body['id']}").json()["industry"] == "Software"


def test_a_missing_name_is_refused_with_a_message_for_the_field(client: TestClient) -> None:
    response = client.post("/api/organizations", json={"name": "   "})

    assert response.status_code == 422
    assert response.json() == {"errors": {"name": "This is required."}}


def test_unknown_fields_are_refused(client: TestClient) -> None:
    assert client.post("/api/organizations", json={"name": "A", "colour": "red"}).status_code == 422


def test_list_includes_counts(client: TestClient, organization: dict, contact: dict) -> None:
    client.post("/api/deals", json=deal_body(organization["id"]))

    [row] = client.get("/api/organizations").json()

    assert (row["contact_count"], row["deal_count"]) == (1, 1)


def test_edit_changes_only_the_fields_sent(client: TestClient, organization: dict) -> None:
    client.patch(f"/api/organizations/{organization['id']}", json={"industry": "Retail"})

    updated = client.patch(f"/api/organizations/{organization['id']}", json={"notes": "Big"}).json()

    assert (updated["name"], updated["industry"], updated["notes"]) == ("Acme Ltd", "Retail", "Big")


def test_the_name_can_not_be_emptied_or_nulled(client: TestClient, organization: dict) -> None:
    url = f"/api/organizations/{organization['id']}"

    assert client.patch(url, json={"name": ""}).status_code == 422
    assert client.patch(url, json={"name": None}).json() == {"errors": {"name": "This is required."}}


def test_a_missing_organization_is_404(client: TestClient) -> None:
    for call in (client.get, client.delete):
        response = call("/api/organizations/999")
        assert response.status_code == 404
        assert "message" in response.json()
    assert client.patch("/api/organizations/999", json={"name": "x"}).status_code == 404
    assert client.get("/api/organizations/999/delete-impact").status_code == 404


def test_delete_impact_counts_everything_a_delete_removes(
    client: TestClient, organization: dict, database_url: str
) -> None:
    org_id = organization["id"]
    person = client.post("/api/contacts", json={"name": "Ada", "organization_id": org_id, "status": "lead"}).json()
    deal = client.post("/api/deals", json=deal_body(org_id)).json()
    # Activities arrive through the API in the next phase, so this adds them to the database directly.
    _add_activities(database_url, contact_id=person["id"], deal_id=deal["id"])

    impact = client.get(f"/api/organizations/{org_id}/delete-impact").json()

    assert impact == {"contacts": 1, "deals": 1, "activities": 2}


def test_deleting_an_organization_deletes_its_contacts_deals_and_activities(
    client: TestClient, organization: dict, database_url: str
) -> None:
    org_id = organization["id"]
    person = client.post("/api/contacts", json={"name": "Ada", "organization_id": org_id, "status": "lead"}).json()
    deal = client.post("/api/deals", json=deal_body(org_id)).json()
    other = client.post("/api/organizations", json={"name": "Other"}).json()
    _add_activities(database_url, contact_id=person["id"], deal_id=deal["id"])

    assert client.delete(f"/api/organizations/{org_id}").status_code == 204

    assert client.get(f"/api/contacts/{person['id']}").status_code == 404
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404
    assert _count_activities(database_url) == 0
    assert client.get(f"/api/organizations/{other['id']}").status_code == 200


def test_organization_page_lists_its_contacts_and_deals(client: TestClient, organization: dict, contact: dict) -> None:
    client.post("/api/deals", json=deal_body(organization["id"], contact_id=contact["id"]))

    page = client.get(f"/api/organizations/{organization['id']}").json()

    assert [c["name"] for c in page["contacts"]] == ["Ada Lovelace"]
    assert [d["name"] for d in page["deals"]] == ["Big deal"]


def _add_activities(database_url: str, contact_id: int, deal_id: int) -> None:
    from datetime import datetime

    from sqlalchemy import insert

    from backend.app.db.tables import activities

    with make_engine(database_url).begin() as conn:
        now = datetime(2026, 6, 1)
        conn.execute(insert(activities).values(type="note", description="a", occurred_at=now, contact_id=contact_id))
        conn.execute(insert(activities).values(type="note", description="b", occurred_at=now, deal_id=deal_id))


def _count_activities(database_url: str) -> int:
    from sqlalchemy import func, select

    from backend.app.db.tables import activities

    with make_engine(database_url).begin() as conn:
        return conn.execute(select(func.count()).select_from(activities)).scalar_one()
