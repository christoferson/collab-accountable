from pydantic import Field, field_validator

from backend.app.domain.entities import ContactStatus
from backend.app.schemas.common import PatchBody, RequestBody, ResponseBody, UtcDateTime, blank_to_none
from backend.app.schemas.organizations import DealSummary


class ContactCreate(RequestBody):
    name: str = Field(min_length=1, max_length=200)
    organization_id: int
    status: ContactStatus
    email: str | None = Field(default=None, max_length=254)
    phone: str | None = Field(default=None, max_length=50)
    job_title: str | None = Field(default=None, max_length=100)

    _blank = field_validator("email", "phone", "job_title", mode="before")(blank_to_none)


class ContactUpdate(PatchBody):
    required_fields = ("name", "organization_id", "status")

    name: str | None = Field(default=None, min_length=1, max_length=200)
    organization_id: int | None = None
    status: ContactStatus | None = None
    email: str | None = Field(default=None, max_length=254)
    phone: str | None = Field(default=None, max_length=50)
    job_title: str | None = Field(default=None, max_length=100)

    _blank = field_validator("email", "phone", "job_title", mode="before")(blank_to_none)


class ContactOut(ResponseBody):
    id: int
    name: str
    email: str | None
    phone: str | None
    job_title: str | None
    status: ContactStatus
    organization_id: int
    created_at: UtcDateTime


class ContactListItem(ContactOut):
    organization_name: str


class OrganizationLink(ResponseBody):
    id: int
    name: str


class ContactDetail(ContactOut):
    organization: OrganizationLink
    deals: list[DealSummary]
    added_by: str
    changed_by: str


class ContactDeleteImpact(ResponseBody):
    activities: int
    deals_cleared: int
