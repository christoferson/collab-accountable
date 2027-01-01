"""Works out what an import would add, skip and leave out. It reads and saves nothing."""

import re
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import date
from decimal import ROUND_HALF_UP, Decimal
from typing import Any

from pydantic import ValidationError

from backend.app.domain.entities import Contact, Deal, Organization
from backend.app.domain.errors import ValidationFailed
from backend.app.domain.stages import Stage
from backend.app.importer.files import Row, Table
from backend.app.schemas.common import field_message
from backend.app.schemas.contacts import ContactCreate
from backend.app.schemas.deals import DealCreate
from backend.app.schemas.organizations import OrganizationCreate

KINDS = ("organizations", "contacts", "deals")

# The stages HubSpot starts a company with (M7).
STAGE_GUESSES = {
    "appointment scheduled": Stage("new"),
    "qualified to buy": Stage("qualified"),
    "presentation scheduled": Stage("proposal"),
    "decision maker bought-in": Stage("proposal"),
    "contract sent": Stage("negotiation"),
    "closed won": Stage("won"),
    "closed lost": Stage("lost"),
}


@dataclass(frozen=True)
class Existing:
    organizations: list[Organization]
    contacts: list[Contact]
    deals: list[Deal]


@dataclass(frozen=True)
class Ref:
    """A record already saved, by its id, or one this import adds, by its place in the plan's list."""

    saved_id: int | None = None
    new: int | None = None


@dataclass(frozen=True)
class NewContact:
    values: dict[str, Any]
    organization: Ref


@dataclass(frozen=True)
class NewDeal:
    values: dict[str, Any]
    organization: Ref
    contact: Ref | None
    # The stage's name in the file, in lower case.
    stage: str


@dataclass(frozen=True)
class Note:
    type: str
    source: str
    row: int
    name: str
    reason: str


@dataclass
class Plan:
    organizations: list[dict[str, Any]] = field(default_factory=list)
    contacts: list[NewContact] = field(default_factory=list)
    deals: list[NewDeal] = field(default_factory=list)
    skipped: dict[str, int] = field(default_factory=lambda: dict.fromkeys(KINDS, 0))
    left_out: list[Note] = field(default_factory=list)
    without_contact: list[Note] = field(default_factory=list)
    # The stages of the deals to add, by name in lower case: the name as first written, and how many deals.
    stages: dict[str, tuple[str, int]] = field(default_factory=dict)


class LeftOut(Exception):
    pass


def _key(text: str) -> str:
    return text.strip().casefold()


def _first(cell: str) -> str:
    """Several associated records share a cell, separated by semicolons."""
    return cell.split(";")[0].strip()


def _checked(schema: type, entity: type, **values: Any) -> dict[str, Any]:
    """The screens' own rules, from the request model and then the record. Only the values they return are used."""
    try:
        checked = schema(**values).model_dump()
        entity(**{**checked, "probability": 0} if entity is Deal else checked)
    except ValidationError as error:
        first = error.errors()[0]
        raise LeftOut(f"{_label(str(first['loc'][-1]))}: {field_message(first)}") from error
    except ValidationFailed as error:
        name, message = next(iter(error.errors.items()))
        raise LeftOut(f"{_label(name)}: {message}") from error
    return checked


def _label(name: str) -> str:
    return name.replace("_", " ").capitalize()


def _value(amount: str) -> int:
    if not amount:
        return 0
    if not re.fullmatch(r"\d{1,12}(\.\d+)?", amount):
        raise LeftOut(f"The amount, {amount}, isn't a plain number.")
    return int(Decimal(amount).quantize(Decimal(1), rounding=ROUND_HALF_UP))


def _close_date(text: str) -> date:
    if not text:
        raise LeftOut("No close date.")
    found = re.fullmatch(r"(\d{4}-\d{2}-\d{2})([ T].*)?", text)
    try:
        return date.fromisoformat(found.group(1) if found else "")
    except ValueError as error:
        raise LeftOut(f"The close date, {text}, isn't a date like 2026-07-01.") from error


class _Planner:
    def __init__(self, existing: Existing) -> None:
        self.plan = Plan()
        self.organization_names: dict[Ref, str] = {}
        self.organizations: dict[str, Ref] = {}
        self.company_ids: dict[str, Ref] = {}
        self.emails: dict[str, Ref] = {}
        self.people: dict[tuple[str, Ref], Ref] = {}
        self.contact_ids: dict[str, Ref] = {}
        self.contact_details: dict[Ref, tuple[str, Ref]] = {}
        self.deals: set[tuple[str, Ref]] = set()
        # Both lists are in id order, so of two with the same name the older one is kept.
        for organization in existing.organizations:
            ref = Ref(saved_id=organization.saved_id)
            self.organizations.setdefault(_key(organization.name), ref)
            self.organization_names[ref] = organization.name
        for contact in existing.contacts:
            self._remember_contact(
                Ref(saved_id=contact.saved_id), contact.name, contact.email, Ref(saved_id=contact.organization_id)
            )
        self.deals.update((_key(deal.name), Ref(saved_id=deal.organization_id)) for deal in existing.deals)

    def _remember_contact(self, ref: Ref, name: str, email: str | None, organization: Ref) -> None:
        if email:
            self.emails.setdefault(_key(email), ref)
        self.people.setdefault((_key(name), organization), ref)
        self.contact_details[ref] = (name, organization)

    def _organization_of(self, row: Row) -> Ref:
        by_id = self.company_ids.get(_first(row.get("Associated Company IDs")))
        if by_id:
            return by_id
        name = _first(row.get("Associated Company"))
        if not name:
            raise LeftOut("No company.")
        if _key(name) not in self.organizations:
            raise LeftOut(f"Its company, {name}, isn't in the files or in Accountable.")
        return self.organizations[_key(name)]

    def organization(self, row: Row) -> None:
        values = _checked(
            OrganizationCreate,
            Organization,
            name=row.get("Company name"),
            website=row.get("Company Domain Name"),
            industry=row.get("Industry"),
        )
        ref = self.organizations.get(_key(values["name"]))
        if ref:
            self.plan.skipped["organizations"] += 1
        else:
            ref = Ref(new=len(self.plan.organizations))
            self.plan.organizations.append(values)
            self.organizations[_key(values["name"])] = ref
            self.organization_names[ref] = values["name"]
        if row.get("Record ID"):
            self.company_ids[row.get("Record ID")] = ref

    def contact(self, row: Row) -> None:
        organization = self._organization_of(row)
        values = _checked(
            ContactCreate,
            Contact,
            name=_contact_name(row),
            # A stand-in until the organization is saved.
            organization_id=organization.saved_id or 1,
            status="lead",
            email=row.get("Email"),
            phone=row.get("Phone Number"),
            job_title=row.get("Job Title"),
        )
        email = values["email"]
        ref = self.emails.get(_key(email)) if email else self.people.get((_key(values["name"]), organization))
        if ref:
            self.plan.skipped["contacts"] += 1
        else:
            ref = Ref(new=len(self.plan.contacts))
            self.plan.contacts.append(NewContact(values, organization))
            self._remember_contact(ref, values["name"], email, organization)
        if row.get("Record ID"):
            self.contact_ids[row.get("Record ID")] = ref

    def _main_contact(self, row: Row, organization: Ref) -> tuple[Ref | None, str]:
        """The deal's contact, or why it has none."""
        identity = _first(row.get("Associated Contact IDs"))
        written = _first(row.get("Associated Contact"))
        if not identity and not written:
            return None, ""
        in_brackets = re.search(r"\(([^()]+)\)\s*$", written)
        ref = self.contact_ids.get(identity)
        if ref is None and in_brackets:
            ref = self.emails.get(_key(in_brackets.group(1)))
        if ref is None:
            return None, "Its contact isn't in the files or in Accountable."
        name, works_at = self.contact_details[ref]
        if works_at != organization:
            return None, f"{name} isn't at {self.organization_names[organization]}."
        return ref, ""

    def deal(self, row: Row, source: str) -> None:
        stage = row.get("Deal Stage")
        if not stage:
            raise LeftOut("No deal stage.")
        organization = self._organization_of(row)
        currency = row.get("Currency").upper()
        if currency not in ("", "USD"):
            raise LeftOut(f"Its currency is {currency}. Accountable holds US dollars only.")
        values = _checked(
            DealCreate,
            Deal,
            name=row.get("Deal Name"),
            organization_id=organization.saved_id or 1,
            # Which stage it becomes can still be changed, and no other rule depends on it.
            stage=Stage("new"),
            value=_value(row.get("Amount")),
            close_date=_close_date(row.get("Close Date")),
        )
        key = (_key(values["name"]), organization)
        if key in self.deals:
            self.plan.skipped["deals"] += 1
            return
        self.deals.add(key)
        contact, reason = self._main_contact(row, organization)
        if reason:
            self.plan.without_contact.append(Note("deals", source, row.number, values["name"], reason))
        self.plan.deals.append(NewDeal(values, organization, contact, _key(stage)))
        written, count = self.plan.stages.get(_key(stage), (stage, 0))
        self.plan.stages[_key(stage)] = (written, count + 1)


def _contact_name(row: Row) -> str:
    return f"{row.get('First Name')} {row.get('Last Name')}".strip()


def _name(kind: str, row: Row) -> str:
    if kind == "contacts":
        return _contact_name(row)
    return row.get("Company name" if kind == "organizations" else "Deal Name")


def make_plan(tables: Mapping[str, Table], existing: Existing) -> Plan:
    planner = _Planner(existing)
    # Companies first, then contacts, then deals, so that each can find the ones it belongs to.
    for kind, key in zip(KINDS, ("companies", "contacts", "deals"), strict=True):
        table = tables.get(key)
        for row in table.rows if table else []:
            try:
                if kind == "organizations":
                    planner.organization(row)
                elif kind == "contacts":
                    planner.contact(row)
                else:
                    planner.deal(row, table.source if table else "")
            except LeftOut as reason:
                source = table.source if table else ""
                planner.plan.left_out.append(Note(kind, source, row.number, _name(kind, row), str(reason)))
    return planner.plan
