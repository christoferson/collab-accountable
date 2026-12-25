import json
from dataclasses import replace
from datetime import UTC, date, datetime

import pytest

from backend.app.config import REPO_ROOT
from backend.app.domain.entities import Activity, ActivityType, Contact, ContactStatus, Deal, Organization
from backend.app.domain.errors import ValidationFailed
from backend.app.domain.stages import Stage, is_open, stage_order, usual_probability


def _deal(**overrides) -> Deal:
    deal = Deal(name="d", organization_id=1, stage=Stage.NEW, value=0, probability=5, close_date=date(2026, 1, 1))
    return replace(deal, **overrides)


def _contact(**overrides) -> Contact:
    contact = Contact(name="A", organization_id=1, status=ContactStatus.LEAD)
    return replace(contact, **overrides)


def test_stages_match_the_shared_file() -> None:
    shared = json.loads((REPO_ROOT / "shared" / "stages.json").read_text())["stages"]

    assert [stage.value for stage in sorted(Stage, key=stage_order)] == [s["key"] for s in shared]
    assert {s["key"]: usual_probability(Stage(s["key"])) for s in shared} == {
        "new": 5,
        "qualified": 20,
        "proposal": 45,
        "negotiation": 70,
        "won": 100,
        "lost": 0,
    }
    assert [is_open(stage) for stage in sorted(Stage, key=stage_order)] == [True] * 4 + [False] * 2


def test_an_organization_needs_a_name() -> None:
    with pytest.raises(ValidationFailed) as error:
        Organization(name="   ")

    assert error.value.errors == {"name": "Enter a name."}


def test_a_contact_needs_a_name_and_a_sensible_email() -> None:
    with pytest.raises(ValidationFailed) as error:
        Contact(name="", organization_id=1, status=ContactStatus.LEAD, email="nope")

    assert set(error.value.errors) == {"name", "email"}


def test_a_contact_status_must_be_known() -> None:
    with pytest.raises(ValidationFailed) as error:
        _contact(status="vip")

    assert set(error.value.errors) == {"status"}


@pytest.mark.parametrize(
    ("overrides", "field"),
    [
        ({"name": ""}, "name"),
        ({"value": -1}, "value"),
        ({"probability": 101}, "probability"),
        ({"probability": -1}, "probability"),
        ({"stage": "maybe"}, "stage"),
        ({"position": -1}, "position"),
    ],
)
def test_a_deal_refuses_bad_values(overrides: dict, field: str) -> None:
    with pytest.raises(ValidationFailed) as error:
        _deal(**overrides)

    assert field in error.value.errors


def test_a_deal_accepts_the_edges() -> None:
    assert _deal(value=0, probability=0).probability == 0
    assert _deal(probability=100).probability == 100


def test_changing_an_entity_checks_the_rules_again() -> None:
    with pytest.raises(ValidationFailed):
        replace(_deal(), probability=500)


def _activity(**overrides) -> Activity:
    activity = Activity(
        type=ActivityType.NOTE, description="Called", occurred_at=datetime(2026, 3, 10, 9, tzinfo=UTC), contact_id=1
    )
    return replace(activity, **overrides)


def test_an_activity_has_exactly_one_of_contact_and_deal() -> None:
    with pytest.raises(ValidationFailed):
        _activity(contact_id=None, deal_id=None)
    with pytest.raises(ValidationFailed):
        _activity(contact_id=1, deal_id=2)
    assert _activity(contact_id=None, deal_id=2).deal_id == 2


def test_a_follow_up_can_not_be_before_the_activity() -> None:
    with pytest.raises(ValidationFailed) as error:
        _activity(follow_up_date=date(2026, 3, 8))

    assert "follow_up_date" in error.value.errors
    assert _activity(follow_up_date=date(2026, 3, 10)).follow_up_date == date(2026, 3, 10)
    # One day earlier is allowed, because the UTC day can be a day ahead of the day the person is in.
    assert _activity(follow_up_date=date(2026, 3, 9)).follow_up_date == date(2026, 3, 9)
