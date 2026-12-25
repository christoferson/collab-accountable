from fastapi.testclient import TestClient

from backend.tests.conftest import deal_body


def _log(client: TestClient, **body) -> dict:
    body = {"type": "call", "description": "Talked it over", **body}
    response = client.post("/api/activities", json=body)
    assert response.status_code == 201, response.text
    return response.json()


def test_log_on_a_contact_defaults_to_now(client: TestClient, contact: dict) -> None:
    activity = _log(client, contact_id=contact["id"])

    assert activity["contact_name"] == "Ada Lovelace"
    assert activity["deal_name"] is None
    assert activity["done"] is False
    assert activity["occurred_at"].endswith("Z")
    assert activity["occurred_at"] == "2026-06-15T12:00:00Z"


def test_log_on_a_deal_with_a_date_and_follow_up(client: TestClient, organization: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"])).json()

    activity = _log(
        client,
        deal_id=deal["id"],
        occurred_at="2026-06-10T14:30:00+02:00",
        follow_up_date="2026-06-20",
    )

    assert activity["occurred_at"] == "2026-06-10T12:30:00Z"
    assert activity["follow_up_date"] == "2026-06-20"
    assert activity["overdue"] is False


def test_an_activity_needs_a_description_and_one_parent(client: TestClient, contact: dict, organization: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"])).json()

    assert client.post(
        "/api/activities", json={"type": "note", "description": "", "contact_id": contact["id"]}
    ).json() == {"errors": {"description": "This is required."}}
    neither = client.post("/api/activities", json={"type": "note", "description": "x"})
    both = client.post(
        "/api/activities", json={"type": "note", "description": "x", "contact_id": contact["id"], "deal_id": deal["id"]}
    )
    assert neither.status_code == both.status_code == 422
    assert "contact_id" in neither.json()["errors"]


def test_people_can_not_log_a_stage_change(client: TestClient, contact: dict) -> None:
    response = client.post(
        "/api/activities", json={"type": "stage_change", "description": "x", "contact_id": contact["id"]}
    )

    assert response.status_code == 422
    assert "type" in response.json()["errors"]


def test_the_contact_or_deal_must_exist(client: TestClient) -> None:
    assert client.post("/api/activities", json={"type": "note", "description": "x", "contact_id": 99}).json() == {
        "errors": {"contact_id": "Choose a contact that exists."}
    }
    assert client.post("/api/activities", json={"type": "note", "description": "x", "deal_id": 99}).json() == {
        "errors": {"deal_id": "Choose a deal that exists."}
    }


def test_a_follow_up_before_the_activity_is_refused(client: TestClient, contact: dict) -> None:
    response = client.post(
        "/api/activities",
        json={
            "type": "note",
            "description": "x",
            "contact_id": contact["id"],
            "occurred_at": "2026-06-10T09:00:00Z",
            "follow_up_date": "2026-06-08",
        },
    )

    assert response.status_code == 422
    assert "follow_up_date" in response.json()["errors"]


def test_a_follow_up_on_the_local_day_before_the_utc_day_is_accepted(client: TestClient, contact: dict) -> None:
    # 21:00 on 9 June in New York is 01:00 on 10 June in UTC. A follow-up for "today" is 9 June.
    response = client.post(
        "/api/activities",
        json={
            "type": "call",
            "description": "x",
            "contact_id": contact["id"],
            "occurred_at": "2026-06-10T01:00:00Z",
            "follow_up_date": "2026-06-09",
        },
    )

    assert response.status_code == 201


def test_marking_done_is_not_blocked_by_the_follow_up_rule(client: TestClient, contact: dict) -> None:
    created = client.post(
        "/api/activities",
        json={
            "type": "call",
            "description": "x",
            "contact_id": contact["id"],
            "occurred_at": "2026-06-10T01:00:00Z",
            "follow_up_date": "2026-06-09",
        },
    ).json()

    response = client.patch(f"/api/activities/{created['id']}", json={"done": True})

    assert response.status_code == 200
    assert response.json()["done"] is True


def test_timeline_is_newest_first(client: TestClient, contact: dict) -> None:
    for day, text in (("2026-06-01", "old"), ("2026-06-12", "new"), ("2026-06-05", "middle")):
        _log(client, contact_id=contact["id"], description=text, occurred_at=f"{day}T09:00:00Z")

    texts = [a["description"] for a in client.get(f"/api/activities?contact_id={contact['id']}").json()]

    assert texts == ["new", "middle", "old"]


def test_a_contacts_timeline_includes_the_entries_of_their_deals(
    client: TestClient, organization: dict, contact: dict
) -> None:
    theirs = client.post(
        "/api/deals", json=deal_body(organization["id"], contact_id=contact["id"], name="Theirs")
    ).json()
    others = client.post("/api/deals", json=deal_body(organization["id"], name="Not theirs")).json()
    _log(client, contact_id=contact["id"], description="on contact", occurred_at="2026-06-01T09:00:00Z")
    _log(client, deal_id=theirs["id"], description="on their deal", occurred_at="2026-06-02T09:00:00Z")
    _log(client, deal_id=others["id"], description="on another deal", occurred_at="2026-06-03T09:00:00Z")

    rows = client.get(f"/api/activities?contact_id={contact['id']}").json()

    assert [r["description"] for r in rows] == ["on their deal", "on contact"]
    assert rows[0]["deal_name"] == "Theirs"
    deal_rows = client.get(f"/api/activities?deal_id={theirs['id']}").json()
    assert [r["description"] for r in deal_rows] == ["on their deal"]


def test_a_timeline_needs_exactly_one_of_contact_and_deal(client: TestClient, contact: dict) -> None:
    assert client.get("/api/activities").status_code == 422
    assert client.get(f"/api/activities?contact_id={contact['id']}&deal_id=1").status_code == 422
    assert client.get("/api/activities?contact_id=999").status_code == 404
    assert client.get("/api/activities?deal_id=999").status_code == 404


def test_edit_and_mark_done(client: TestClient, contact: dict) -> None:
    activity = _log(client, contact_id=contact["id"], follow_up_date="2026-06-10", occurred_at="2026-06-01T09:00:00Z")
    assert activity["overdue"] is True

    done = client.patch(f"/api/activities/{activity['id']}", json={"done": True, "description": "Updated"}).json()

    assert (done["done"], done["description"], done["overdue"]) == (True, "Updated", False)
    assert client.patch(f"/api/activities/{activity['id']}", json={"done": False}).json()["overdue"] is True


def test_clearing_the_follow_up_clears_done(client: TestClient, contact: dict) -> None:
    activity = _log(client, contact_id=contact["id"], follow_up_date="2026-06-20")
    client.patch(f"/api/activities/{activity['id']}", json={"done": True})

    cleared = client.patch(f"/api/activities/{activity['id']}", json={"follow_up_date": None}).json()

    assert (cleared["follow_up_date"], cleared["done"]) == (None, False)


def test_delete_an_activity(client: TestClient, contact: dict) -> None:
    activity = _log(client, contact_id=contact["id"])

    assert client.delete(f"/api/activities/{activity['id']}").status_code == 204
    assert client.get(f"/api/activities?contact_id={contact['id']}").json() == []
    assert client.delete(f"/api/activities/{activity['id']}").status_code == 404


def test_stage_change_entries_can_not_be_edited_or_deleted(client: TestClient, organization: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"])).json()
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "qualified", "index": 0})
    [entry] = client.get(f"/api/activities?deal_id={deal['id']}").json()

    assert client.patch(f"/api/activities/{entry['id']}", json={"description": "x"}).status_code == 409
    assert client.patch(f"/api/activities/{entry['id']}", json={"done": True}).status_code == 409
    response = client.delete(f"/api/activities/{entry['id']}")
    assert response.status_code == 409
    assert "automatically" in response.json()["message"]
    assert len(client.get(f"/api/activities?deal_id={deal['id']}").json()) == 1


def test_deleting_a_contact_deletes_their_activities_and_the_delete_impact_counts_them(
    client: TestClient, organization: dict, contact: dict
) -> None:
    _log(client, contact_id=contact["id"])
    _log(client, contact_id=contact["id"], description="second")

    assert client.get(f"/api/contacts/{contact['id']}/delete-impact").json()["activities"] == 2
    client.delete(f"/api/contacts/{contact['id']}")

    assert client.get("/api/dashboard").json()["recent_activity"] == []


def test_deleting_a_deal_deletes_its_activities(client: TestClient, organization: dict) -> None:
    deal = client.post("/api/deals", json=deal_body(organization["id"])).json()
    _log(client, deal_id=deal["id"])
    client.post(f"/api/deals/{deal['id']}/move", json={"stage": "qualified", "index": 0})

    assert client.get(f"/api/deals/{deal['id']}/delete-impact").json() == {"activities": 2}
    client.delete(f"/api/deals/{deal['id']}")

    assert client.get("/api/dashboard").json()["recent_activity"] == []
