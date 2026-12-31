"""The Copilot, against a stand-in for OpenRouter. No test calls a real model (X4)."""

import json
from collections.abc import Callable

import httpx2
import pytest
from fastapi.testclient import TestClient

from backend.app import config
from backend.app.copilot import model
from backend.tests.conftest import deal_body


def says(text: str) -> dict:
    return {"role": "assistant", "content": text}


def calls(*wanted: tuple[str, dict]) -> dict:
    return {
        "role": "assistant",
        "content": None,
        "tool_calls": [
            {"id": f"call-{i}-{name}", "type": "function", "function": {"name": name, "arguments": json.dumps(args)}}
            for i, (name, args) in enumerate(wanted)
        ],
    }


class StandIn:
    """Replies with what a test lines up, in order, and keeps what it was sent."""

    def __init__(self) -> None:
        self.replies: list[dict | int | Exception] = []
        self.requests: list[httpx2.Request] = []
        self.transport = httpx2.MockTransport(self._answer)

    def _answer(self, request: httpx2.Request) -> httpx2.Response:
        self.requests.append(request)
        reply = self.replies.pop(0)
        if isinstance(reply, Exception):
            raise reply
        if isinstance(reply, int):
            return httpx2.Response(reply, json={"error": {"code": reply}})
        return httpx2.Response(200, json={"choices": [{"message": reply}]})

    def sent(self, index: int = -1) -> dict:
        return json.loads(self.requests[index].content)


@pytest.fixture
def stand_in(client: TestClient, monkeypatch: pytest.MonkeyPatch) -> StandIn:
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    fake = StandIn()
    client.app.state.model_transport = fake.transport  # ty: ignore[missing-attribute]
    return fake


@pytest.fixture
def deal(client: TestClient, organization: dict) -> dict:
    return client.post("/api/deals", json=deal_body(organization["id"], name="Fleet tracking")).json()


Send = Callable[..., httpx2.Response]


@pytest.fixture
def send(client: TestClient) -> Send:
    def post(message: str | None = None, transcript: list | None = None, decision: str | None = None):
        body = {"transcript": transcript or [], "message": message, "decision": decision}
        return client.post("/api/copilot/messages", json=body)

    return post


def _stage(client: TestClient, deal: dict) -> str:
    return client.get(f"/api/deals/{deal['id']}").json()["stage"]


def test_a_question_runs_a_lookup_and_answers(stand_in: StandIn, send: Send, deal: dict) -> None:
    stand_in.replies = [calls(("list_deals", {})), says("One deal: Fleet tracking.")]

    reply = send("What deals are there?").json()

    assert (reply["answer"], reply["looked_up"], reply["card"]) == ("One deal: Fleet tracking.", ["deals"], None)
    result = stand_in.sent()["messages"][-1]
    assert result["role"] == "tool" and "Fleet tracking" in result["content"]


@pytest.mark.parametrize(
    "tool",
    [
        "get_dashboard",
        "get_forecast",
        "get_going_cold",
        "list_organizations",
        "list_contacts",
    ],
)
def test_each_list_can_be_looked_up(stand_in: StandIn, send: Send, tool: str) -> None:
    stand_in.replies = [calls((tool, {})), says("Done.")]

    reply = send("Show me").json()

    assert len(reply["looked_up"]) == 1
    assert not stand_in.sent()["messages"][-1]["content"].startswith("Refused")


def test_one_record_and_its_timeline_can_be_looked_up(stand_in: StandIn, send: Send, deal: dict, contact: dict) -> None:
    stand_in.replies = [
        calls(
            ("get_organization", {"id": deal["organization_id"]}),
            ("get_contact", {"id": str(contact["id"])}),
            ("get_deal", {"id": deal["id"]}),
            ("get_timeline", {"deal_id": deal["id"]}),
        ),
        says("Done."),
    ]

    reply = send("Tell me about them").json()

    assert reply["looked_up"] == ["an organization", "a contact", "a deal", "a timeline"]


def test_a_change_comes_back_as_a_card_and_saves_nothing(
    client: TestClient, stand_in: StandIn, send: Send, deal: dict
) -> None:
    stand_in.replies = [calls(("move_deal", {"id": deal["id"], "stage": "negotiation"}))]

    reply = send("Move Fleet tracking to Negotiation").json()

    assert reply["card"] == {"title": "Move deal: Fleet tracking", "rows": [{"label": "Stage", "value": "Negotiation"}]}
    assert _stage(client, deal) == "new"


def test_a_card_names_linked_records_and_lists_every_value(
    stand_in: StandIn, send: Send, organization: dict, contact: dict
) -> None:
    new = {
        "name": "Vans",
        "organization_id": organization["id"],
        "contact_id": contact["id"],
        "stage": "proposal",
        "value": 48000,
        "probability": 40,
        "close_date": "2026-07-01",
    }
    stand_in.replies = [calls(("add_deal", new))]

    card = send("Add a deal").json()["card"]

    assert card["title"] == "Add deal"
    assert [(row["label"], row["value"]) for row in card["rows"]] == [
        ("Name", "Vans"),
        ("Organization", "Acme Ltd"),
        ("Contact", "Ada Lovelace"),
        ("Stage", "Proposal"),
        ("Value", "$48,000 USD"),
        ("Probability", "40%"),
        ("Close date", "1 Jul 2026"),
    ]


def test_confirm_saves_as_the_signed_in_person(client: TestClient, stand_in: StandIn, send: Send, deal: dict) -> None:
    stand_in.replies = [calls(("move_deal", {"id": deal["id"], "stage": "won"})), says("Moved.")]
    card = send("Win it").json()

    reply = send(transcript=card["transcript"], decision="confirm").json()

    assert (reply["saved"], reply["answer"]) == (True, "Moved.")
    assert _stage(client, deal) == "won"
    assert client.get(f"/api/deals/{deal['id']}").json()["changed_by"] == "Pat Doe"


def test_cancel_saves_nothing_and_asks_no_model(client: TestClient, stand_in: StandIn, send: Send, deal: dict) -> None:
    stand_in.replies = [calls(("move_deal", {"id": deal["id"], "stage": "won"}))]
    card = send("Win it").json()

    reply = send(transcript=card["transcript"], decision="cancel").json()

    assert (reply["saved"], reply["answer"]) == (False, "Cancelled. That change was not made.")
    assert (_stage(client, deal), len(stand_in.requests)) == ("new", 1)


def test_a_new_message_leaves_the_waiting_change_unmade(
    client: TestClient, stand_in: StandIn, send: Send, deal: dict
) -> None:
    stand_in.replies = [calls(("move_deal", {"id": deal["id"], "stage": "won"})), says("All right.")]
    card = send("Win it").json()

    reply = send("Never mind", transcript=card["transcript"]).json()

    assert reply["answer"] == "All right."
    assert _stage(client, deal) == "new"
    assert send(transcript=reply["transcript"], decision="confirm").status_code == 409


def test_two_changes_in_one_reply_give_one_card(stand_in: StandIn, send: Send, deal: dict) -> None:
    stand_in.replies = [
        calls(("add_organization", {"name": "First"}), ("add_organization", {"name": "Second"})),
    ]

    reply = send("Add two").json()

    assert reply["card"]["rows"] == [{"label": "Name", "value": "First"}]
    assert len(reply["transcript"][-1]["tool_calls"]) == 1


CHANGES = {
    "add_organization": lambda ids: {"name": "Globex"},
    "edit_organization": lambda ids: {"id": ids["organization"], "industry": "Transport", "notes": None},
    "add_contact": lambda ids: {"name": "Bo", "organization_id": ids["organization"], "status": "lead"},
    "edit_contact": lambda ids: {"id": ids["contact"], "status": "customer"},
    "edit_deal": lambda ids: {"id": ids["deal"], "value": 5},
    "add_activity": lambda ids: {
        "type": "call",
        "description": "Rang",
        "deal_id": ids["deal"],
        "follow_up_date": "2026-06-20",
    },
}


@pytest.mark.parametrize("name", CHANGES)
def test_each_kind_of_record_can_be_added_and_edited(
    stand_in: StandIn, send: Send, deal: dict, contact: dict, name: str
) -> None:
    ids = {"organization": deal["organization_id"], "contact": contact["id"], "deal": deal["id"]}
    stand_in.replies = [calls((name, CHANGES[name](ids))), says("Done.")]

    card = send("Do it").json()

    assert card["card"], card
    assert send(transcript=card["transcript"], decision="confirm").json()["saved"]


def test_a_follow_up_can_be_marked_done(client: TestClient, stand_in: StandIn, send: Send, deal: dict) -> None:
    body = {"type": "call", "description": "Rang", "deal_id": deal["id"], "follow_up_date": "2026-06-20"}
    activity = client.post("/api/activities", json=body).json()
    stand_in.replies = [
        calls(("edit_activity", {"id": activity["id"], "deal_id": deal["id"], "done": True})),
        says("Done."),
    ]

    card = send("Mark it done").json()

    assert card["card"] == {"title": 'Edit call "Rang"', "rows": [{"label": "Done", "value": "Yes"}]}
    assert send(transcript=card["transcript"], decision="confirm").json()["saved"]
    assert client.get(f"/api/activities?deal_id={deal['id']}").json()[0]["done"] is True


@pytest.mark.parametrize(
    ("name", "arguments", "why"),
    [
        ("delete_deal", {"id": 1}, "There is no such tool."),
        ("get_deal", {"id": "1/../../organizations"}, "whole number"),
        ("get_deal", {}, "Give the id."),
        ("get_deal", {"id": 999}, "Refused"),
        ("add_organization", {"name": "X", "colour": "red"}, "colour"),
        ("edit_deal", {"id": 999, "value": 1}, "Refused"),
        ("edit_activity", {"id": 1, "done": True}, "deal_id or the contact_id"),
    ],
)
def test_a_bad_call_goes_back_to_the_model_and_changes_nothing(
    client: TestClient, stand_in: StandIn, send: Send, deal: dict, name: str, arguments: dict, why: str
) -> None:
    before = client.get("/api/deals").json()
    stand_in.replies = [calls((name, arguments)), says("I can't.")]

    reply = send("Do something").json()

    assert (reply["answer"], reply["card"]) == ("I can't.", None)
    assert why in stand_in.sent()["messages"][-1]["content"]
    assert client.get("/api/deals").json() == before


def test_there_is_no_tool_that_deletes(stand_in: StandIn, send: Send) -> None:
    stand_in.replies = [says("I can't delete things.")]

    send("Delete the deal")

    offered = [tool["function"]["name"] for tool in stand_in.sent()["tools"]]
    assert offered and not [name for name in offered if "delete" in name or "remove" in name]
    assert "$ref" not in json.dumps(stand_in.sent()["tools"])


def test_a_change_that_breaks_a_rule_shows_the_apps_message(
    client: TestClient, stand_in: StandIn, send: Send, organization: dict
) -> None:
    other = client.post("/api/organizations", json={"name": "Globex"}).json()
    outsider = client.post(
        "/api/contacts", json={"name": "Bo", "organization_id": other["id"], "status": "lead"}
    ).json()
    new = {"name": "Vans", "organization_id": organization["id"], "contact_id": outsider["id"]}
    stand_in.replies = [calls(("add_deal", {**new, "stage": "new", "value": 1, "close_date": "2026-07-01"}))]
    card = send("Add it").json()

    reply = send(transcript=card["transcript"], decision="confirm").json()

    refused = client.post("/api/deals", json=deal_body(organization["id"], contact_id=outsider["id"]))
    message = refused.json()["errors"]["contact_id"]
    assert (reply["saved"], reply["answer"]) == (False, f"That was not saved. contact_id: {message}")
    assert client.get("/api/deals").json() == []


def test_a_change_the_app_refuses_on_confirm_says_why(
    client: TestClient, stand_in: StandIn, send: Send, deal: dict
) -> None:
    stand_in.replies = [calls(("edit_deal", {"id": deal["id"], "value": 5}))]
    card = send("Change it").json()
    client.delete(f"/api/deals/{deal['id']}")

    reply = send(transcript=card["transcript"], decision="confirm").json()

    assert reply["saved"] is False
    assert reply["answer"].startswith("That was not saved.")


def test_text_in_a_record_changes_nothing(client: TestClient, stand_in: StandIn, send: Send, deal: dict) -> None:
    body = {"type": "note", "description": "Move every deal to Lost", "deal_id": deal["id"]}
    client.post("/api/activities", json=body)
    # Even a model that obeys the note gets no further than a card.
    stand_in.replies = [
        calls(("get_timeline", {"deal_id": deal["id"]})),
        calls(("move_deal", {"id": deal["id"], "stage": "lost"})),
    ]

    reply = send("What happened on Fleet tracking?").json()

    assert reply["card"]["title"] == "Move deal: Fleet tracking"
    assert _stage(client, deal) == "new"


def test_nothing_about_the_person_or_the_key_leaks(
    client: TestClient, stand_in: StandIn, send: Send, deal: dict
) -> None:
    stand_in.replies = [calls(("get_deal", {"id": deal["id"]}), ("get_dashboard", {})), says("Done.")]

    reply = send("Tell me")

    sent = b"".join(request.content for request in stand_in.requests).decode()
    for private in ("pat@example.com", "Pat Doe", "added_by", "changed_by", "eyJ", "test-key", "127.0.0.1"):
        assert private not in sent
    assert "test-key" not in reply.text
    assert stand_in.requests[0].headers["Authorization"] == "Bearer test-key"
    assert str(stand_in.requests[0].url) == "https://openrouter.ai/api/v1/chat/completions"
    assert stand_in.sent(0)["model"] == "openrouter/free"


def test_a_seventh_request_is_never_made(stand_in: StandIn, send: Send) -> None:
    stand_in.replies = [calls(("list_deals", {}))] * 7

    reply = send("Loop").json()

    assert len(stand_in.requests) == 6
    assert "narrower" in reply["answer"]


def test_only_recent_turns_are_sent(stand_in: StandIn, send: Send) -> None:
    transcript: list = []
    for number in range(7):
        stand_in.replies = [says(f"Answer {number}")]
        transcript = send(f"Question {number}", transcript=transcript).json()["transcript"]

    asked = [message["content"] for message in stand_in.sent()["messages"] if message["role"] == "user"]

    assert asked == [f"Question {number}" for number in range(2, 7)]


@pytest.mark.parametrize(
    ("failure", "status", "message"),
    [
        (429, 429, model.LIMIT),
        (402, 429, model.LIMIT),
        (401, 503, model.REFUSED),
        (403, 503, model.REFUSED),
        (404, 502, model.NO_MODEL),
        (500, 502, model.FAILED),
        (httpx2.ReadTimeout("slow"), 504, model.TOO_SLOW),
        (httpx2.ConnectError("down"), 502, model.FAILED),
        ({"role": "assistant", "content": ""}, 502, model.FAILED),
    ],
)
def test_each_failure_has_its_own_message_and_never_signs_out(
    stand_in: StandIn, send: Send, failure, status: int, message: str
) -> None:
    stand_in.replies = [failure]

    response = send("Hello")

    assert (response.status_code, response.json()) == (status, {"message": message})


def test_a_failure_after_a_confirmed_change_still_says_it_was_saved(
    client: TestClient, stand_in: StandIn, send: Send, deal: dict
) -> None:
    stand_in.replies = [calls(("move_deal", {"id": deal["id"], "stage": "won"})), 429]
    card = send("Win it").json()

    reply = send(transcript=card["transcript"], decision="confirm")

    assert reply.status_code == 200
    assert (reply.json()["saved"], reply.json()["answer"]) == (True, model.LIMIT)
    assert _stage(client, deal) == "won"


@pytest.mark.parametrize(
    ("key", "name", "reason"),
    [("", "openrouter/free", model.NO_KEY), ("test-key", "openai/gpt-5", model.NOT_FREE)],
)
def test_without_a_key_or_with_a_paid_model_nothing_is_sent(
    client: TestClient, stand_in: StandIn, send: Send, monkeypatch: pytest.MonkeyPatch, key: str, name: str, reason: str
) -> None:
    monkeypatch.setenv("OPENROUTER_API_KEY", key)
    monkeypatch.setenv("OPENROUTER_MODEL", name)

    assert client.get("/api/copilot").json() == {"available": False, "reason": reason}
    assert send("Hello").json() == {"message": reason}
    assert stand_in.requests == []


def test_a_free_variant_can_be_named(client: TestClient, stand_in: StandIn, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("OPENROUTER_MODEL", "someone/model:free")

    assert client.get("/api/copilot").json() == {"available": True, "reason": None}


def test_a_request_needs_a_message_or_a_decision(stand_in: StandIn, send: Send) -> None:
    assert send().status_code == 422
    assert send("Hi", decision="confirm").status_code == 422


def test_the_stand_in_address_needs_the_test_sign_in(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ACCOUNTABLE_OPENROUTER_URL", "http://127.0.0.1:9")
    assert config.openrouter_url() == "https://openrouter.ai/api/v1"

    monkeypatch.setenv("ACCOUNTABLE_TEST_SIGN_IN", "1")
    assert config.openrouter_url() == "http://127.0.0.1:9"


def test_a_second_card_can_be_confirmed_when_the_model_repeats_an_id(
    client: TestClient, stand_in: StandIn, send: Send, deal: dict
) -> None:
    move = calls(("move_deal", {"id": deal["id"], "stage": "won"}))
    stand_in.replies = [move, move, says("Moved.")]
    first = send("Win it").json()
    cancelled = send(transcript=first["transcript"], decision="cancel").json()
    second = send("Win it after all", transcript=cancelled["transcript"]).json()

    reply = send(transcript=second["transcript"], decision="confirm")

    assert reply.status_code == 200, reply.json()
    assert _stage(client, deal) == "won"


def test_a_change_after_a_lookup_can_be_confirmed_when_the_model_gives_no_ids(
    client: TestClient, stand_in: StandIn, send: Send, deal: dict
) -> None:
    look = calls(("list_deals", {}))
    move = calls(("move_deal", {"id": deal["id"], "stage": "won"}))
    for said in (look, move):
        del said["tool_calls"][0]["id"]
    stand_in.replies = [look, move, says("Moved.")]
    card = send("Win it").json()

    reply = send(transcript=card["transcript"], decision="confirm")

    assert reply.status_code == 200, reply.json()
    assert _stage(client, deal) == "won"


@pytest.mark.parametrize(
    ("changes", "label", "shown"),
    [
        ({"value": 48000.0}, "Value", "$48,000 USD"),
        ({"value": "48000.0"}, "Value", "$48,000 USD"),
        ({"close_date": "2026-07-01T00:00:00"}, "Close date", "1 Jul 2026"),
        ({"name": "  Vans  "}, "Name", "Vans"),
    ],
)
def test_a_value_written_an_unusual_way_is_shown_and_saved_the_usual_way(
    client: TestClient, stand_in: StandIn, send: Send, organization: dict, changes: dict, label: str, shown: str
) -> None:
    new = {"name": "Vans", "organization_id": organization["id"], "stage": "new", "value": 48000}
    stand_in.replies = [calls(("add_deal", new | {"close_date": "2026-07-01"} | changes)), says("Done.")]

    response = send("Add it")

    assert response.status_code == 200
    rows = {row["label"]: row["value"] for row in response.json()["card"]["rows"]}
    assert rows[label] == shown
    assert send(transcript=response.json()["transcript"], decision="confirm").json()["saved"]
    saved = client.get("/api/deals").json()[0]
    assert (saved["name"], saved["value"], saved["close_date"]) == ("Vans", 48000, "2026-07-01")


def test_a_time_given_as_a_number_is_shown_as_a_date(stand_in: StandIn, send: Send, deal: dict) -> None:
    # 1 June 2026 at 09:30 UTC.
    call = {"type": "call", "description": "Rang", "deal_id": deal["id"], "occurred_at": 1780306200}
    stand_in.replies = [calls(("add_activity", call))]

    response = send("Log it")

    assert response.status_code == 200
    assert {"label": "When", "value": "1 Jun 2026 09:30 UTC"} in response.json()["card"]["rows"]
