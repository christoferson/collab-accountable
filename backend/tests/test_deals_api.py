from fastapi.testclient import TestClient

from backend.tests.conftest import deal_body


def test_a_new_deal_starts_at_its_stages_usual_probability(client: TestClient, organization: dict) -> None:
    for stage, expected in [("new", 5), ("qualified", 20), ("proposal", 45), ("negotiation", 70), ("won", 100), ("lost", 0)]:
        deal = client.post("/api/deals", json=deal_body(organization["id"], stage=stage)).json()
        assert deal["probability"] == expected


def test_the_probability_can_be_set_by_hand(client: TestClient, organization: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"], stage="qualified", probability=0)).json()

    assert deal["probability"] == 0


def test_new_deals_go_to_the_top_of_their_column(client: TestClient, organization: dict) -> None:
    first = client.post("/api/deals", json=deal_body(organization["id"], name="First")).json()
    second = client.post("/api/deals", json=deal_body(organization["id"], name="Second")).json()
    other = client.post("/api/deals", json=deal_body(organization["id"], name="Other", stage="won")).json()

    rows = client.get("/api/deals").json()

    assert [(r["name"], r["position"]) for r in rows] == [("Second", 0), ("First", 1), ("Other", 0)]
    assert (first["position"], second["position"], other["position"]) == (0, 0, 0)


def test_the_list_is_ordered_by_stage_then_position(client: TestClient, organization: dict) -> None:
    for name, stage in [("w", "won"), ("n", "new"), ("l", "lost"), ("p", "proposal")]:
        client.post("/api/deals", json=deal_body(organization["id"], name=name, stage=stage))

    assert [r["name"] for r in client.get("/api/deals").json()] == ["n", "p", "w", "l"]


def test_list_includes_organization_and_contact_names(client: TestClient, organization: dict, contact: dict) -> None:
    client.post("/api/deals", json=deal_body(organization["id"], contact_id=contact["id"]))

    [row] = client.get("/api/deals").json()

    assert (row["organization_name"], row["contact_name"]) == ("Acme Ltd", "Ada Lovelace")


def test_bad_values_get_a_message_each(client: TestClient, organization: dict) -> None:
    body = deal_body(organization["id"], name="", value=-5, probability=101, stage="maybe", close_date="soon")

    response = client.post("/api/deals", json=body)

    assert response.status_code == 422
    assert set(response.json()["errors"]) == {"name", "value", "probability", "stage", "close_date"}


def test_a_value_with_cents_is_refused(client: TestClient, organization: dict) -> None:
    response = client.post("/api/deals", json=deal_body(organization["id"], value=10.5))

    assert response.status_code == 422
    assert "value" in response.json()["errors"]


def test_the_organization_must_exist(client: TestClient) -> None:
    assert client.post("/api/deals", json=deal_body(999)).json() == {
        "errors": {"organization_id": "Choose an organization that exists."}
    }


def test_the_contact_must_exist(client: TestClient, organization: dict) -> None:
    response = client.post("/api/deals", json=deal_body(organization["id"], contact_id=999))

    assert response.json() == {"errors": {"contact_id": "Choose a contact that exists."}}


def test_the_contact_must_work_at_the_deals_organization(client: TestClient, organization: dict) -> None:
    other = client.post("/api/organizations", json={"name": "Other"}).json()
    stranger = client.post(
        "/api/contacts", json={"name": "Eve", "organization_id": other["id"], "status": "lead"}
    ).json()

    response = client.post("/api/deals", json=deal_body(organization["id"], contact_id=stranger["id"]))

    assert response.status_code == 422
    assert "contact_id" in response.json()["errors"]
    assert client.get("/api/deals").json() == []


def test_edit_keeps_stage_and_position(client: TestClient, organization: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"], stage="proposal")).json()

    updated = client.patch(f"/api/deals/{deal['id']}", json={"value": 5000, "probability": 60}).json()

    assert (updated["value"], updated["probability"], updated["stage"], updated["position"]) == (5000, 60, "proposal", 0)


def test_stage_is_not_editable_here(client: TestClient, organization: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"])).json()

    assert client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"}).status_code == 422


def test_the_main_contact_can_be_cleared(client: TestClient, organization: dict, contact: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"], contact_id=contact["id"])).json()

    updated = client.patch(f"/api/deals/{deal['id']}", json={"contact_id": None}).json()

    assert updated["contact_id"] is None


def test_changing_the_organization_must_not_strand_the_main_contact(
    client: TestClient, organization: dict, contact: dict
) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"], contact_id=contact["id"])).json()
    other = client.post("/api/organizations", json={"name": "Other"}).json()

    response = client.patch(f"/api/deals/{deal['id']}", json={"organization_id": other["id"]})

    assert response.status_code == 422
    assert "contact_id" in response.json()["errors"]

    fixed = client.patch(f"/api/deals/{deal['id']}", json={"organization_id": other["id"], "contact_id": None})
    assert fixed.status_code == 200


def test_deal_page_has_organization_and_contact(client: TestClient, organization: dict, contact: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"], contact_id=contact["id"])).json()

    page = client.get(f"/api/deals/{deal['id']}").json()

    assert page["organization"]["name"] == "Acme Ltd"
    assert page["contact"] == {"id": contact["id"], "name": "Ada Lovelace"}


def test_delete_a_deal(client: TestClient, organization: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"])).json()

    assert client.get(f"/api/deals/{deal['id']}/delete-impact").json() == {"activities": 0}
    assert client.delete(f"/api/deals/{deal['id']}").status_code == 204
    assert client.get(f"/api/deals/{deal['id']}").status_code == 404


def test_a_failed_request_changes_nothing(client: TestClient, organization: dict) -> None:
    client.post("/api/deals", json=deal_body(organization["id"], contact_id=999))

    assert client.get("/api/deals").json() == []


def test_changes_survive_a_restart(database_url: str, monkeypatch) -> None:
    from fastapi.testclient import TestClient

    from backend.app.main import create_app

    monkeypatch.setenv("ACCOUNTABLE_SEED", "0")
    with TestClient(create_app(database_url)) as first:
        org = first.post("/api/organizations", json={"name": "Kept"}).json()
        first.post("/api/deals", json=deal_body(org["id"], name="Kept deal"))

    with TestClient(create_app(database_url)) as second:
        assert [d["name"] for d in second.get("/api/deals").json()] == ["Kept deal"]
        assert [o["name"] for o in second.get("/api/organizations").json()] == ["Kept"]


def test_error_messages_are_in_plain_words(client: TestClient, organization: dict) -> None:
    body = deal_body(organization["id"], value=-1, probability=101, close_date="2026-13-01", stage="maybe")

    assert client.post("/api/deals", json=body).json()["errors"] == {
        "value": "Enter 0 or more.",
        "probability": "Enter 100 or less.",
        "close_date": "Enter a valid date.",
        "stage": "Choose one of the listed options.",
    }
