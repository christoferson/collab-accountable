from dataclasses import replace
from typing import Any

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.entities import Contact, Deal, Organization
from backend.app.domain.errors import NotFound, ValidationFailed
from backend.app.domain.stages import usual_probability
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.deals import DealRepository
from backend.app.repositories.organizations import OrganizationRepository


def _require(conn: Connection, deal_id: int) -> Deal:
    deal = DealRepository(conn).get(deal_id)
    if deal is None:
        raise NotFound("That deal does not exist.")
    return deal


def _check_references(conn: Connection, deal: Deal) -> None:
    """The organization and main contact exist, and the contact works at the organization."""
    if OrganizationRepository(conn).get(deal.organization_id) is None:
        raise ValidationFailed({"organization_id": "Choose an organization that exists."})
    if deal.contact_id is not None:
        contact = ContactRepository(conn).get(deal.contact_id)
        if contact is None:
            raise ValidationFailed({"contact_id": "Choose a contact that exists."})
        if contact.organization_id != deal.organization_id:
            raise ValidationFailed({"contact_id": "Choose someone who works at this deal's organization."})


def list_deals(conn: Connection) -> list[tuple[Deal, str, str | None]]:
    """Each deal with its organization's name and its main contact's name."""
    organizations = {org.id: org.name for org in OrganizationRepository(conn).list()}
    contacts = {contact.id: contact.name for contact in ContactRepository(conn).list()}
    return [
        (deal, organizations[deal.organization_id], contacts.get(deal.contact_id))
        for deal in DealRepository(conn).list()
    ]


def get_deal(conn: Connection, deal_id: int) -> tuple[Deal, Organization, Contact | None]:
    deal = _require(conn, deal_id)
    organization = OrganizationRepository(conn).get(deal.organization_id)
    contact = ContactRepository(conn).get(deal.contact_id) if deal.contact_id is not None else None
    return deal, organization, contact


def create_deal(conn: Connection, data: dict[str, Any]) -> Deal:
    data = dict(data)
    if data.get("probability") is None:
        # A new deal starts at its stage's usual probability. The user can overwrite it.
        data["probability"] = usual_probability(data["stage"])
    deal = Deal(**data, created_at=clock.now())
    _check_references(conn, deal)
    return DealRepository(conn).add_at_top(deal)


def update_deal(conn: Connection, deal_id: int, changes: dict[str, Any]) -> Deal:
    deal = replace(_require(conn, deal_id), **changes)
    _check_references(conn, deal)
    DealRepository(conn).update(deal)
    return deal


def delete_impact(conn: Connection, deal_id: int) -> dict[str, int]:
    _require(conn, deal_id)
    return DealRepository(conn).delete_impact(deal_id)


def delete_deal(conn: Connection, deal_id: int) -> None:
    _require(conn, deal_id)
    DealRepository(conn).delete(deal_id)
