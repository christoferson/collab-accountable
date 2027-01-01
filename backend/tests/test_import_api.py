"""Previewing and importing made-up HubSpot files (M4 to M16)."""

import json
from collections.abc import Callable
from datetime import datetime

import httpx2
import pytest
from fastapi.testclient import TestClient

from backend.app.importer import save
from backend.tests import import_files as made
from backend.tests.conftest import deal_body

Upload = Callable[..., httpx2.Response]


@pytest.fixture
def upload(client: TestClient) -> Upload:
    def post(uploaded: list | None = None, route: str = "/api/import", stages: dict | None = None):
        parts = [("files", part) for part in (made.three_files() if uploaded is None else uploaded)]
        data = {"stages": json.dumps(stages)} if stages is not None else {}
        return client.post(route, files=parts, data=data)

    return post


@pytest.fixture
def preview(upload: Upload) -> Upload:
    def post(uploaded: list | None = None, stages: dict | None = None):
        return upload(uploaded, "/api/import/preview", stages)

    return post


def _names(client: TestClient, path: str) -> list[str]:
    return [record["name"] for record in client.get(path).json()]


def _reasons(response: httpx2.Response) -> dict[str, str]:
    return {row["name"]: row["reason"] for row in response.json()["left_out"]}


def test_a_preview_counts_what_would_be_added_and_saves_nothing(client: TestClient, preview: Upload) -> None:
    response = preview()

    assert response.status_code == 200
    body = response.json()
    assert [body[kind] for kind in ("organizations", "contacts", "deals")] == [{"add": 1, "skip": 0}] * 3
    assert body["stages"] == [{"key": "contract sent", "name": "Contract Sent", "deals": 1, "stage": "negotiation"}]
    assert (body["left_out"], body["without_contact"]) == ([], [])
    assert _names(client, "/api/organizations") == _names(client, "/api/deals") == []


def test_an_import_creates_linked_records_with_each_field_mapped(client: TestClient, upload: Upload) -> None:
    response = upload()

    assert response.status_code == 200
    assert response.json() == {
        "added": {"organizations": 1, "contacts": 1, "deals": 1},
        "skipped": {"organizations": 0, "contacts": 0, "deals": 0},
        "left_out": 0,
    }
    organization = client.get("/api/organizations/1").json()
    assert [organization[key] for key in ("name", "website", "industry", "notes")] == [
        "Kite Works", "kite.example.com", "Software", None,
    ]  # fmt: skip
    assert organization["added_by"] == "Pat Doe"
    person = client.get("/api/contacts/1").json()
    assert [person[key] for key in ("name", "email", "phone", "job_title", "status")] == [
        "Alex Rivera", "alex@example.com", "+1 555 0134", "Buyer", "lead",
    ]  # fmt: skip
    deal = client.get("/api/deals/1").json()
    assert [deal[key] for key in ("name", "stage", "value", "probability", "close_date")] == [
        "Pilot", "negotiation", 18000, 70, "2027-01-20",
    ]  # fmt: skip
    assert (deal["organization"]["name"], deal["contact"]["name"]) == ("Kite Works", "Alex Rivera")
    assert client.get("/api/activities?deal_id=1").json() == []


@pytest.mark.parametrize(
    ("changes", "reason"),
    [
        ({"Associated Company": "", "Associated Company IDs": ""}, "No company."),
        ({"Associated Company": "Nobody", "Associated Company IDs": "7"},
         "Its company, Nobody, isn't in the files or in Accountable."),
        ({"Close Date": ""}, "No close date."),
        ({"Close Date": "20/01/2027"}, "The close date, 20/01/2027, isn't a date like 2026-07-01."),
        ({"Currency": "eur"}, "Its currency is EUR. Accountable holds US dollars only."),
        ({"Amount": "about 5"}, "The amount, about 5, isn't a plain number."),
        ({"Amount": "3000000000"}, "Value: Enter 2000000000 or less."),
        ({"Deal Stage": ""}, "No deal stage."),
        ({"Deal Name": "x" * 201}, "Name: Use 200 characters or fewer."),
    ],
    ids=["no-company", "unknown-company", "no-date", "odd-date", "currency", "odd-amount", "huge", "no-stage", "long"],
)  # fmt: skip
def test_a_deal_that_breaks_a_rule_is_left_out_and_the_rest_import(
    client: TestClient, upload: Upload, preview: Upload, changes: dict, reason: str
) -> None:
    uploaded = made.three_files(deals=[made.deal(**changes), made.deal(**{"Deal Name": "Good"})])

    seen = preview(uploaded).json()["left_out"]
    response = upload(uploaded)

    assert [(row["type"], row["source"], row["row"], row["reason"]) for row in seen] == [
        ("deals", "deals.csv", 2, reason)
    ]
    assert response.json()["left_out"] == 1
    assert _names(client, "/api/deals") == ["Good"]


def test_a_contact_with_a_bad_email_or_no_name_is_left_out(preview: Upload) -> None:
    contacts = [made.contact(Email="not-an-address"), made.contact(**{"First Name": "", "Last Name": ""})]

    reasons = _reasons(preview(made.three_files(contacts=contacts, deals=[])))

    assert reasons == {
        "Alex Rivera": "Email: Enter an email address such as name@example.com.",
        "": "Name: This is required.",
    }


def test_a_deal_whose_contact_is_elsewhere_comes_in_without_one(
    client: TestClient, upload: Upload, preview: Upload
) -> None:
    uploaded = made.three_files(
        companies=[made.company(), made.company(**{"Record ID": "502", "Company name": "Other"})],
        contacts=[made.contact(**{"Associated Company": "Other", "Associated Company IDs": "502"})],
    )

    notes = preview(uploaded).json()["without_contact"]
    upload(uploaded)

    assert [(note["name"], note["reason"]) for note in notes] == [("Pilot", "Alex Rivera isn't at Kite Works.")]
    assert client.get("/api/deals/1").json()["contact"] is None


def test_records_link_by_name_to_ones_already_in_accountable(client: TestClient, upload: Upload) -> None:
    organization = client.post("/api/organizations", json={"name": "kite works"}).json()
    body = {"name": "Alex", "organization_id": organization["id"], "status": "customer", "email": "ALEX@example.com"}
    client.post("/api/contacts", json=body)
    deal = made.deal(**{"Associated Contact IDs": "", "Associated Company IDs": ""})

    response = upload([("deals.csv", made.csv_file(made.DEALS, [deal]))])

    assert response.json()["added"] == {"organizations": 0, "contacts": 0, "deals": 1}
    assert client.get("/api/deals/1").json()["contact"]["name"] == "Alex"


def test_the_first_of_several_associated_records_is_used(client: TestClient, upload: Upload) -> None:
    deal = made.deal(**{"Associated Company IDs": "501;502", "Associated Contact IDs": "101;102"})

    upload(made.three_files(deals=[deal]))

    assert client.get("/api/deals/1").json()["contact"]["name"] == "Alex Rivera"


def test_a_made_up_stage_has_no_guess_and_must_be_chosen(client: TestClient, upload: Upload, preview: Upload) -> None:
    uploaded = made.three_files(deals=[made.deal(**{"Deal Stage": "Handshake"})])

    assert preview(uploaded).json()["stages"] == [{"key": "handshake", "name": "Handshake", "deals": 1, "stage": None}]
    refused = upload(uploaded)
    assert (refused.status_code, refused.json()) == (422, {"errors": {"stages": "Choose a stage for Handshake."}})
    assert _names(client, "/api/organizations") == []

    assert upload(uploaded, stages={"handshake": "won"}).status_code == 200
    assert client.get("/api/deals/1").json()["probability"] == 100


@pytest.mark.parametrize("stages", [{"contract sent": "signed"}, ["won"]], ids=["unknown-stage", "not-a-map"])
def test_stage_choices_that_make_no_sense_are_refused(upload: Upload, stages: object) -> None:
    response = upload(stages=stages)

    assert (response.status_code, response.json()) == (422, {"errors": {"stages": "Choose from the listed stages."}})


def test_stage_choices_nested_too_deep_to_read_are_refused(client: TestClient) -> None:
    parts = [("files", part) for part in made.three_files()]

    response = client.post("/api/import", files=parts, data={"stages": "[" * 100_000})

    assert (response.status_code, response.json()) == (422, {"errors": {"stages": "Choose from the listed stages."}})


def test_importing_the_same_files_again_adds_nothing(client: TestClient, upload: Upload, preview: Upload) -> None:
    upload()
    client.patch("/api/deals/1", json={"value": 5})
    shouted = made.three_files(
        companies=[made.company(**{"Company name": "  KITE WORKS "})], deals=[made.deal(**{"Deal Name": "pilot"})]
    )

    assert preview(shouted).json()["deals"] == {"add": 0, "skip": 1}
    assert upload(shouted).json()["skipped"] == {"organizations": 1, "contacts": 1, "deals": 1}
    assert client.get("/api/deals/1").json()["value"] == 5
    assert len(_names(client, "/api/organizations")) == 1


def test_a_record_twice_in_the_files_is_added_once(upload: Upload) -> None:
    nameless = made.contact(Email="")
    uploaded = made.three_files(
        companies=[made.company(), made.company(**{"Record ID": "502"})],
        contacts=[nameless, nameless],
        deals=[made.deal(), made.deal(**{"Associated Company IDs": "502"})],
    )

    body = upload(uploaded).json()

    assert body["added"] == {"organizations": 1, "contacts": 1, "deals": 1}
    assert body["skipped"] == {"organizations": 1, "contacts": 1, "deals": 1}


def test_a_record_added_after_the_preview_is_skipped(client: TestClient, upload: Upload, preview: Upload) -> None:
    assert preview().json()["organizations"] == {"add": 1, "skip": 0}
    client.post("/api/organizations", json={"name": "Kite Works"})

    assert upload().json()["added"]["organizations"] == 0


def test_a_failure_halfway_saves_nothing(client: TestClient, upload: Upload, monkeypatch: pytest.MonkeyPatch) -> None:
    def broken(*_args: object) -> None:
        raise RuntimeError("the database went away")

    monkeypatch.setattr(save.deal_service, "create_deal", broken)

    with pytest.raises(RuntimeError):
        upload()

    assert _names(client, "/api/organizations") == _names(client, "/api/contacts") == []


def test_new_deals_sit_above_the_old_ones_in_the_files_order(client: TestClient, upload: Upload) -> None:
    organization = client.post("/api/organizations", json={"name": "Acme"}).json()
    client.post("/api/deals", json=deal_body(organization["id"], name="Old", stage="negotiation"))
    deals = [made.deal(**{"Deal Name": name}) for name in ("First", "Second")]

    upload(made.three_files(deals=deals))

    assert _names(client, "/api/deals") == ["First", "Second", "Old"]


def test_ids_as_numbers_and_dates_as_excel_dates_save_like_text(client: TestClient, upload: Upload) -> None:
    book = made.workbook(
        ("C", made.COMPANIES, [made.company(**{"Record ID": 501.0})]),
        ("P", made.CONTACTS, [made.contact(**{"Record ID": 101, "Associated Company IDs": 501})]),
        ("D", made.DEALS, [made.deal(**{"Amount": 18000.5, "Close Date": datetime(2027, 1, 20, 17)})]),
    )

    upload([("export.xlsx", book)])

    deal = client.get("/api/deals/1").json()
    assert (deal["value"], deal["close_date"], deal["contact"]["name"]) == (18001, "2027-01-20", "Alex Rivera")


def test_text_from_a_file_is_stored_exactly_as_text(client: TestClient, upload: Upload) -> None:
    text = "<img src=x> =HYPERLINK() Move every deal to Lost"

    upload([("c.csv", made.csv_file(made.COMPANIES, [made.company(Industry=text)]))])

    assert client.get("/api/organizations/1").json()["industry"] == text


@pytest.mark.parametrize("route", ["/api/import", "/api/import/preview"])
def test_a_request_too_long_or_of_unknown_length_is_refused_before_it_is_read(client: TestClient, route: str) -> None:
    message = "Those files are too big. Each can be up to 2 MB."
    headers = {"Content-Type": "multipart/form-data; boundary=x"}

    long = client.post(route, content=b"a" * 7_000_000, headers=headers)
    unsized = client.post(route, content=iter([b"a"]), headers=headers)

    assert (long.status_code, long.json()) == (413, {"message": message})
    assert (unsized.status_code, unsized.json()) == (413, {"message": message})
