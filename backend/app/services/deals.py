from typing import Any

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.entities import Contact, Deal, Organization
from backend.app.domain.errors import NotFound
from backend.app.domain.stages import usual_probability
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.deals import DealRepository
from backend.app.repositories.organizations import OrganizationRepository
from backend.app.services.deal_rules import check_deal_references


def _require(conn: Connection, deal_id: int) -> Deal:
    deal = DealRepository(conn).get(deal_id)
    if deal is None:
        raise NotFound("That deal does not exist.")
    return deal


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
    if organization is None:
        raise NotFound("That organization does not exist.")
    contact = ContactRepository(conn).get(deal.contact_id) if deal.contact_id is not None else None
    return deal, organization, contact


def create_deal(conn: Connection, data: dict[str, Any], user_id: int) -> Deal:
    data = dict(data)
    if data.get("probability") is None:
        # A new deal starts at its stage's usual probability. The user can overwrite it.
        data["probability"] = usual_probability(data["stage"])
    deal = Deal(**data, created_at=clock.now(), created_by_id=user_id, updated_by_id=user_id)
    check_deal_references(conn, deal)
    # The new card goes to the top, which renumbers its column.
    DealRepository(conn).lock_all()
    return DealRepository(conn).add_at_top(deal)


def delete_impact(conn: Connection, deal_id: int) -> dict[str, int]:
    _require(conn, deal_id)
    return DealRepository(conn).delete_impact(deal_id)


def delete_deal(conn: Connection, deal_id: int) -> None:
    _require(conn, deal_id)
    DealRepository(conn).delete(deal_id)
