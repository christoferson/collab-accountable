"""The four kinds of record, and the people who add them. Each checks its own rules when it is built, and again when it is changed
with dataclasses.replace, so an invalid record can't exist."""

from dataclasses import dataclass
from datetime import date, datetime, timedelta
from enum import StrEnum

from backend.app.domain.errors import NotFound, ValidationFailed
from backend.app.domain.stages import Stage


class ContactStatus(StrEnum):
    LEAD = "lead"
    QUALIFIED = "qualified"
    CUSTOMER = "customer"


class ActivityType(StrEnum):
    NOTE = "note"
    CALL = "call"
    EMAIL = "email"
    STAGE_CHANGE = "stage_change"


def _check(errors: dict[str, str]) -> None:
    if errors:
        raise ValidationFailed(errors)


def _blank(text: str | None) -> bool:
    return text is None or not text.strip()


@dataclass(frozen=True, kw_only=True)
class _Stored:
    id: int | None = None

    @property
    def saved_id(self) -> int:
        """The id of a record that has been saved. A record that hasn't been saved has none."""
        if self.id is None:
            raise NotFound("That record has not been saved.")
        return self.id


@dataclass(frozen=True, kw_only=True)
class _Record(_Stored):
    """A record that says who added it and who last changed it."""

    created_by_id: int | None = None
    updated_by_id: int | None = None


@dataclass(frozen=True)
class User(_Stored):
    email: str
    name: str | None = None
    # The Supabase user's id. The sample data's author has none.
    auth_id: str | None = None

    @property
    def display_name(self) -> str:
        return (self.name or "").strip() or self.email

    @property
    def initials(self) -> str:
        """The first letters of the first and last words of a name, or the first letter of an email address."""
        words = (self.name or "").split()
        if not words:
            return self.email[:1].upper()
        chosen = [words[0]] if len(words) == 1 else [words[0], words[-1]]
        return "".join(word[0] for word in chosen).upper()


@dataclass(frozen=True)
class Organization(_Record):
    name: str
    website: str | None = None
    industry: str | None = None
    notes: str | None = None
    created_at: datetime | None = None

    def __post_init__(self) -> None:
        errors: dict[str, str] = {}
        if _blank(self.name):
            errors["name"] = "Enter a name."
        _check(errors)


@dataclass(frozen=True)
class Contact(_Record):
    name: str
    organization_id: int
    status: ContactStatus
    email: str | None = None
    phone: str | None = None
    job_title: str | None = None
    created_at: datetime | None = None

    def __post_init__(self) -> None:
        errors: dict[str, str] = {}
        if _blank(self.name):
            errors["name"] = "Enter a name."
        if self.status not in tuple(ContactStatus):
            errors["status"] = "Choose lead, qualified or customer."
        if self.email is not None and not ("@" in self.email and "." in self.email.split("@")[-1]):
            errors["email"] = "Enter an email address such as name@example.com."
        _check(errors)


@dataclass(frozen=True)
class Deal(_Record):
    name: str
    organization_id: int
    stage: Stage
    value: int
    probability: int
    close_date: date
    contact_id: int | None = None
    position: int = 0
    created_at: datetime | None = None

    def __post_init__(self) -> None:
        errors: dict[str, str] = {}
        if _blank(self.name):
            errors["name"] = "Enter a name."
        if self.stage not in tuple(Stage):
            errors["stage"] = "Choose a stage."
        if self.value < 0:
            errors["value"] = "Enter an amount of 0 or more."
        if not 0 <= self.probability <= 100:
            errors["probability"] = "Enter a probability from 0 to 100."
        if self.position < 0:
            errors["position"] = "Position can't be negative."
        _check(errors)


@dataclass(frozen=True)
class CompanySettings:
    """What the whole team shares. The defaults are how it starts, before anyone has saved."""

    company_name: str | None = None
    cold_after_days: int = 21
    updated_by_id: int | None = None
    updated_at: datetime | None = None

    def __post_init__(self) -> None:
        errors: dict[str, str] = {}
        if self.company_name is not None and len(self.company_name) > 100:
            errors["company_name"] = "Use 100 characters or fewer."
        if not 1 <= self.cold_after_days <= 365:
            errors["cold_after_days"] = "Enter a number from 1 to 365."
        _check(errors)


@dataclass(frozen=True)
class Activity(_Record):
    type: ActivityType
    description: str
    occurred_at: datetime
    contact_id: int | None = None
    deal_id: int | None = None
    follow_up_date: date | None = None
    done: bool = False

    def __post_init__(self) -> None:
        errors: dict[str, str] = {}
        if self.type not in tuple(ActivityType):
            errors["type"] = "Choose note, call or email."
        if _blank(self.description):
            errors["description"] = "Enter a description."
        if (self.contact_id is None) == (self.deal_id is None):
            errors["contact_id"] = "Log an activity on a contact or on a deal, not both."
        # occurred_at is in UTC but the follow-up is a calendar date the person chose where they are. The two can be
        # a day apart (21:00 on 15 June in New York is 16 June in UTC), so a follow-up one day earlier is allowed.
        # The form checks the exact local day before it sends anything.
        if self.follow_up_date is not None and self.follow_up_date < self.occurred_at.date() - timedelta(days=1):
            errors["follow_up_date"] = "The follow-up can't be before the activity."
        _check(errors)
