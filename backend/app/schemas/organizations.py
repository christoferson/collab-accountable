from datetime import date

from pydantic import Field, field_validator

from backend.app.domain.entities import ContactStatus
from backend.app.domain.stages import Stage
from backend.app.schemas.common import PatchBody, RequestBody, ResponseBody, UtcDateTime, blank_to_none


class OrganizationCreate(RequestBody):
    name: str = Field(min_length=1, max_length=200)
    website: str | None = Field(default=None, max_length=300)
    industry: str | None = Field(default=None, max_length=100)
    notes: str | None = Field(default=None, max_length=5000)

    _blank = field_validator("website", "industry", "notes", mode="before")(blank_to_none)


class OrganizationUpdate(PatchBody):
    required_fields = ("name",)

    name: str | None = Field(default=None, min_length=1, max_length=200)
    website: str | None = Field(default=None, max_length=300)
    industry: str | None = Field(default=None, max_length=100)
    notes: str | None = Field(default=None, max_length=5000)

    _blank = field_validator("website", "industry", "notes", mode="before")(blank_to_none)


class OrganizationOut(ResponseBody):
    id: int
    name: str
    website: str | None
    industry: str | None
    notes: str | None
    created_at: UtcDateTime


class OrganizationListItem(OrganizationOut):
    contact_count: int
    deal_count: int


class ContactSummary(ResponseBody):
    id: int
    name: str
    job_title: str | None
    email: str | None
    status: ContactStatus


class DealSummary(ResponseBody):
    id: int
    name: str
    stage: Stage
    value: int
    probability: int
    close_date: date


class OrganizationDetail(OrganizationOut):
    contacts: list[ContactSummary]
    deals: list[DealSummary]
    added_by: str
    changed_by: str


class OrganizationDeleteImpact(ResponseBody):
    contacts: int
    deals: int
    activities: int
