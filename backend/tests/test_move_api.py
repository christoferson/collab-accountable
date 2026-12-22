from fastapi.testclient import TestClient

from backend.tests.conftest import TODAY, deal_body


def _make(client: TestClient, org_id: int, name: str, stage: str = "new", **extra) -> dict:
    return client.post("/api/deals", json=deal_body(org_id, name=name, stage=stage, **extra)).json()


def _column(client: TestClient, stage: str) -> list[tuple[str, int]]:
    rows = [d for d in client.get("/api/deals").json() if d["stage"] == stage]
    return [(d["name"], d["position"]) for d in rows]


def _timeline(client: TestClient, deal_id: int) -> list[str]:
    return [a["description"] for a in client.get(f"/api/activities?deal_id={deal_id}").json()]


def test_moving_within_a_column_only_changes_order(client: TestClient, organization: dict) -> None:
    a, b, c = (_make(client, organization["id"], n) for n in "abc")  # column reads c, b, a
    before = client.get(f"/api/deals/{a['id']}").json()

    response = client.post(f"/api/deals/{c['id']}/move", json={"stage": "new", "index": 2})

    assert response.status_code == 200
    assert _column(client, "new") == [("b", 0), ("a", 1), ("c", 2)]
    after = client.get(f"/api/deals/{c['id']}").json()
    assert (after["probability"], after["close_date"]) == (5, "2026-07-01")
    assert before["probability"] == 5
    assert _timeline(client, c["id"]) == []


def test_moving_to_another_column_changes_stage_probability_and_adds_a_timeline_entry(
    client: TestClient, organization: dict
) -> None:
    deal = _make(client, organization["id"], "mover", stage="proposal", probability=60)

    moved = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "index": 0}).json()

    assert (moved["stage"], moved["probability"], moved["close_date"]) == ("negotiation", 70, "2026-07-01")
    assert _timeline(client, deal["id"]) == ["Moved from Proposal to Negotiation"]


def test_both_columns_are_numbered_from_zero_with_no_gaps(client: TestClient, organization: dict) -> None:
    for n in ("q1", "q2", "q3"):
        _make(client, organization["id"], n, stage="qualified")  # reads q3, q2, q1
    for n in ("p1", "p2"):
        _make(client, organization["id"], n, stage="proposal")  # reads p2, p1
    q2 = next(d for d in client.get("/api/deals").json() if d["name"] == "q2")

    client.post(f"/api/deals/{q2['id']}/move", json={"stage": "proposal", "index": 1})

    assert _column(client, "qualified") == [("q3", 0), ("q1", 1)]
    assert _column(client, "proposal") == [("p2", 0), ("q2", 1), ("p1", 2)]


def test_moving_to_won_or_lost_sets_the_close_date_to_today(client: TestClient, organization: dict) -> None:
    for stage, probability in (("won", 100), ("lost", 0)):
        deal = _make(client, organization["id"], stage, stage="negotiation")

        moved = client.post(f"/api/deals/{deal['id']}/move", json={"stage": stage, "index": 0}).json()

        assert moved["close_date"] == TODAY.isoformat()
        assert moved["probability"] == probability


def test_moving_out_of_won_keeps_the_close_date_and_takes_the_new_probability(
    client: TestClient, organization: dict
) -> None:
    deal = _make(client, organization["id"], "reopened", stage="won", close_date="2026-05-20")

    moved = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "proposal", "index": 0}).json()

    assert (moved["close_date"], moved["probability"]) == ("2026-05-20", 45)
    assert _timeline(client, deal["id"]) == ["Moved from Won to Proposal"]


def test_an_index_outside_the_column_is_refused_and_changes_nothing(client: TestClient, organization: dict) -> None:
    deal = _make(client, organization["id"], "stays", stage="proposal")
    _make(client, organization["id"], "other", stage="negotiation")

    response = client.post(f"/api/deals/{deal['id']}/move", json={"stage": "negotiation", "index": 5})

    assert response.status_code == 422
    assert "index" in response.json()["errors"]
    assert _column(client, "proposal") == [("stays", 0)]
    assert _column(client, "negotiation") == [("other", 0)]
    assert _timeline(client, deal["id"]) == []


def test_a_negative_index_or_unknown_stage_is_refused(client: TestClient, organization: dict) -> None:
    deal = _make(client, organization["id"], "d")

    assert client.post(f"/api/deals/{deal['id']}/move", json={"stage": "new", "index": -1}).status_code == 422
    assert client.post(f"/api/deals/{deal['id']}/move", json={"stage": "maybe", "index": 0}).status_code == 422


def test_moving_a_missing_deal_is_404(client: TestClient) -> None:
    assert client.post("/api/deals/999/move", json={"stage": "new", "index": 0}).status_code == 404


def test_editing_the_stage_uses_the_same_rules(client: TestClient, organization: dict) -> None:
    deal = _make(client, organization["id"], "edited", stage="qualified")
    _make(client, organization["id"], "resident", stage="negotiation")

    edited = client.patch(f"/api/deals/{deal['id']}", json={"stage": "negotiation", "value": 777}).json()

    assert (edited["stage"], edited["probability"], edited["value"], edited["position"]) == ("negotiation", 70, 777, 0)
    assert _column(client, "negotiation") == [("edited", 0), ("resident", 1)]
    assert _column(client, "qualified") == []
    assert _timeline(client, deal["id"]) == ["Moved from Qualified to Negotiation"]


def test_a_probability_set_by_hand_stays_until_the_stage_changes(client: TestClient, organization: dict) -> None:
    deal = _make(client, organization["id"], "hand", stage="proposal")

    kept = client.patch(f"/api/deals/{deal['id']}", json={"probability": 55}).json()
    assert kept["probability"] == 55
    same = client.patch(f"/api/deals/{deal['id']}", json={"stage": "proposal", "probability": 58}).json()
    assert same["probability"] == 58
    assert _timeline(client, deal["id"]) == []

    changed = client.patch(f"/api/deals/{deal['id']}", json={"stage": "won"}).json()
    assert (changed["probability"], changed["close_date"]) == (100, TODAY.isoformat())


def test_an_edit_that_fails_does_not_move_the_deal(client: TestClient, organization: dict) -> None:
    deal = _make(client, organization["id"], "atomic", stage="qualified")

    response = client.patch(f"/api/deals/{deal['id']}", json={"stage": "won", "organization_id": 999})

    assert response.status_code == 422
    assert client.get(f"/api/deals/{deal['id']}").json()["stage"] == "qualified"
    assert _timeline(client, deal["id"]) == []
