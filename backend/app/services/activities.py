from dataclasses import replace
from typing import Any

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.entities import Activity, ActivityType
from backend.app.domain.errors import Conflict, NotFound, ValidationFailed
from backend.app.repositories.activities import ActivityRepository
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.deals import DealRepository
from backend.app.services.activity_names import names_for


def _require(repo: ActivityRepository, activity_id: int) -> Activity:
    activity = repo.get(activity_id)
    if activity is None:
        raise NotFound("That activity does not exist.")
    return activity


def _refuse_if_automatic(activity: Activity, action: str) -> None:
    if activity.type == ActivityType.STAGE_CHANGE:
        raise Conflict(f"Stage changes are recorded automatically, so they can't be {action}.")


def timeline(
    conn: Connection, contact_id: int | None, deal_id: int | None
) -> list[tuple[Activity, str | None, str | None, str]]:
    """Newest first. A contact's timeline also holds the entries of the deals they are main contact on."""
    repo = ActivityRepository(conn)
    if contact_id is not None and deal_id is None:
        if ContactRepository(conn).get(contact_id) is None:
            raise NotFound("That contact does not exist.")
        return names_for(conn, repo.for_contact_and_their_deals(contact_id))
    if deal_id is not None and contact_id is None:
        if DealRepository(conn).get(deal_id) is None:
            raise NotFound("That deal does not exist.")
        return names_for(conn, repo.for_deal(deal_id))
    raise ValidationFailed({"contact_id": "Ask for the timeline of a contact or of a deal."})


def log_activity(conn: Connection, data: dict[str, Any], user_id: int) -> Activity:
    data = dict(data)
    if data.get("occurred_at") is None:
        data["occurred_at"] = clock.now()
    activity = Activity(**data, created_by_id=user_id, updated_by_id=user_id)
    if activity.contact_id is not None and ContactRepository(conn).get(activity.contact_id) is None:
        raise ValidationFailed({"contact_id": "Choose a contact that exists."})
    if activity.deal_id is not None and DealRepository(conn).get(activity.deal_id) is None:
        raise ValidationFailed({"deal_id": "Choose a deal that exists."})
    return ActivityRepository(conn).add(activity)


def update_activity(conn: Connection, activity_id: int, changes: dict[str, Any], user_id: int) -> Activity:
    repo = ActivityRepository(conn)
    current = _require(repo, activity_id)
    _refuse_if_automatic(current, "edited")
    changes = dict(changes)
    if changes.get("follow_up_date", current.follow_up_date) is None:
        # With no follow-up there is nothing to be done.
        changes["done"] = False
    activity = replace(current, **changes, updated_by_id=user_id)
    repo.update(activity)
    return activity


def delete_activity(conn: Connection, activity_id: int) -> None:
    repo = ActivityRepository(conn)
    _refuse_if_automatic(_require(repo, activity_id), "deleted")
    repo.delete(activity_id)
