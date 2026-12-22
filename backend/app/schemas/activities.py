from datetime import date
from enum import StrEnum

from pydantic import AwareDatetime, Field, field_validator

from backend.app.domain.entities import ActivityType
from backend.app.schemas.common import PatchBody, RequestBody, ResponseBody, UtcDateTime, blank_to_none


class LoggedType(StrEnum):
    """The types a person can log. Stage changes are only ever recorded automatically."""

    NOTE = "note"
    CALL = "call"
    EMAIL = "email"


class ActivityCreate(RequestBody):
    type: LoggedType
    description: str = Field(min_length=1, max_length=5000)
    contact_id: int | None = None
    deal_id: int | None = None
    # Left out, it is now.
    occurred_at: AwareDatetime | None = None
    follow_up_date: date | None = None


class ActivityUpdate(PatchBody):
    required_fields = ("type", "description", "occurred_at", "done")

    type: LoggedType | None = None
    description: str | None = Field(default=None, min_length=1, max_length=5000)
    occurred_at: AwareDatetime | None = None
    follow_up_date: date | None = None
    done: bool | None = None


class ActivityOut(ResponseBody):
    id: int
    type: ActivityType
    contact_id: int | None
    deal_id: int | None
    description: str
    occurred_at: UtcDateTime
    follow_up_date: date | None
    done: bool


class ActivityListItem(ActivityOut):
    """An activity with the names of what it belongs to, so a timeline or list needs no second request."""

    contact_name: str | None
    deal_name: str | None
    # A follow-up that is not done and is due before today.
    overdue: bool
