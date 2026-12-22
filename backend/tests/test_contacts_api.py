from fastapi.testclient import TestClient

from backend.tests.conftest import deal_body


def test_create_and_list_with_organization_name(client: TestClient, organization: dict) -> None:
    body = {"name": "Ada", "organization_id": organization["id"], "status": "customer", "email": "ada@acme.example"}

    assert client.post("/api/contacts", json=body).status_code == 201

    [row] = client.get("/api/contacts").json()
    assert (row["name"], row["organization_name"], row["status"]) == ("Ada", "Acme Ltd", "customer")


def test_required_fields_get_a_message_each(client: TestClient) -> None:
    response = client.post("/api/contacts", json={"name": ""})

    assert response.status_code == 422
    assert response.json()["errors"] == {
        "name": "This is required.",
        "organization_id": "This is required.",
        "status": "This is required.",
    }


def test_an_unknown_status_is_refused(client: TestClient, organization: dict) -> None:
    body = {"name": "Ada", "organization_id": organization["id"], "status": "vip"}

    response = client.post("/api/contacts", json=body)

    assert response.status_code == 422
    assert "status" in response.json()["errors"]


def test_a_bad_email_is_refused(client: TestClient, organization: dict) -> None:
    body = {"name": "Ada", "organization_id": organization["id"], "status": "lead", "email": "ada"}

    assert client.post("/api/contacts", json=body).json()["errors"] == {
        "email": "Enter an email address such as name@example.com."
    }


def test_the_organization_must_exist(client: TestClient) -> None:
    body = {"name": "Ada", "organization_id": 999, "status": "lead"}

    response = client.post("/api/contacts", json=body)

    assert response.status_code == 422
    assert response.json() == {"errors": {"organization_id": "Choose an organization that exists."}}


def test_edit_a_contact(client: TestClient, contact: dict) -> None:
    updated = client.patch(f"/api/contacts/{contact['id']}", json={"status": "customer", "job_title": "CEO"}).json()

    assert (updated["status"], updated["job_title"], updated["name"]) == ("customer", "CEO", "Ada Lovelace")


def test_a_contact_can_move_organization_when_no_deal_depends_on_them(client: TestClient, contact: dict) -> None:
    other = client.post("/api/organizations", json={"name": "Other"}).json()

    response = client.patch(f"/api/contacts/{contact['id']}", json={"organization_id": other["id"]})

    assert response.status_code == 200
    assert response.json()["organization_id"] == other["id"]


def test_a_contact_can_not_leave_an_organization_while_main_contact_on_its_deal(
    client: TestClient, organization: dict, contact: dict
) -> None:
    client.post("/api/deals", json=deal_body(organization["id"], contact_id=contact["id"], name="Wide deal"))
    other = client.post("/api/organizations", json={"name": "Other"}).json()

    response = client.patch(f"/api/contacts/{contact['id']}", json={"organization_id": other["id"]})

    assert response.status_code == 422
    assert "Wide deal" in response.json()["errors"]["organization_id"]
    assert client.get(f"/api/contacts/{contact['id']}").json()["organization_id"] == organization["id"]


def test_contact_page_has_organization_and_deals(client: TestClient, organization: dict, contact: dict) -> None:
    client.post("/api/deals", json=deal_body(organization["id"], contact_id=contact["id"]))

    page = client.get(f"/api/contacts/{contact['id']}").json()

    assert page["organization"] == {"id": organization["id"], "name": "Acme Ltd"}
    assert [d["name"] for d in page["deals"]] == ["Big deal"]


def test_deleting_a_contact_keeps_their_deals_with_no_main_contact(
    client: TestClient, organization: dict, contact: dict
) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"], contact_id=contact["id"])).json()

    assert client.get(f"/api/contacts/{contact['id']}/delete-impact").json() == {"activities": 0, "deals_cleared": 1}
    assert client.delete(f"/api/contacts/{contact['id']}").status_code == 204

    kept = client.get(f"/api/deals/{deal['id']}")
    assert kept.status_code == 200
    assert kept.json()["contact_id"] is None


def test_a_missing_contact_is_404(client: TestClient) -> None:
    assert client.get("/api/contacts/999").status_code == 404
    assert client.delete("/api/contacts/999").status_code == 404
