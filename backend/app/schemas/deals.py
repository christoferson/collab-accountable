from datetime import date

from pydantic import Field

from backend.app.domain.stages import Stage
from backend.app.schemas.common import PatchBody, RequestBody, ResponseBody, UtcDateTime
from backend.app.schemas.contacts import OrganizationLink


class DealCreate(RequestBody):
    name: str = Field(min_length=1, max_length=200)
    organization_id: int
    contact_id: int | None = None
    stage: Stage
    value: int = Field(ge=0, le=2_000_000_000)
    # Left out, it starts at the stage's usual probability.
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date


class DealMove(RequestBody):
    stage: Stage
    # Where in the column the card goes, 0 is the top.
    index: int = Field(ge=0)


class DealUpdate(PatchBody):
    """A different stage moves the deal to the top of that column and resets its probability and close date."""

    required_fields = ("name", "organization_id", "stage", "value", "probability", "close_date")

    stage: Stage | None = None
    name: str | None = Field(default=None, min_length=1, max_length=200)
    organization_id: int | None = None
    contact_id: int | None = None
    value: int | None = Field(default=None, ge=0, le=2_000_000_000)
    probability: int | None = Field(default=None, ge=0, le=100)
    close_date: date | None = None


class DealOut(ResponseBody):
    id: int
    name: str
    organization_id: int
    contact_id: int | None
    stage: Stage
    value: int
    probability: int
    close_date: date
    position: int
    created_at: UtcDateTime


class DealListItem(DealOut):
    organization_name: str
    contact_name: str | None


class ContactLink(ResponseBody):
    id: int
    name: str


class DealDetail(DealOut):
    organization: OrganizationLink
    contact: ContactLink | None
    added_by: str
    changed_by: str


class DealDeleteImpact(ResponseBody):
    activities: int
