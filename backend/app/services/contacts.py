from dataclasses import replace
from typing import Any

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.entities import Contact, Deal, Organization
from backend.app.domain.errors import NotFound, ValidationFailed
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.deals import DealRepository
from backend.app.repositories.organizations import OrganizationRepository


def _require(conn: Connection, contact_id: int) -> Contact:
    contact = ContactRepository(conn).get(contact_id)
    if contact is None:
        raise NotFound("That contact does not exist.")
    return contact


def _organization(conn: Connection, organization_id: int) -> Organization:
    organization = OrganizationRepository(conn).get(organization_id)
    if organization is None:
        raise ValidationFailed({"organization_id": "Choose an organization that exists."})
    return organization


def list_contacts(conn: Connection) -> list[tuple[Contact, str]]:
    """Each contact with the name of its organization."""
    names = {org.id: org.name for org in OrganizationRepository(conn).list()}
    return [(contact, names[contact.organization_id]) for contact in ContactRepository(conn).list()]


def get_contact(conn: Connection, contact_id: int) -> tuple[Contact, Organization, list[Deal]]:
    contact = _require(conn, contact_id)
    organization = _organization(conn, contact.organization_id)
    deals = DealRepository(conn).list(contact_id=contact_id)
    return contact, organization, deals


def create_contact(conn: Connection, data: dict[str, Any], user_id: int) -> Contact:
    contact = Contact(**data, created_at=clock.now(), created_by_id=user_id, updated_by_id=user_id)
    _organization(conn, contact.organization_id)
    return ContactRepository(conn).add(contact)


def update_contact(conn: Connection, contact_id: int, changes: dict[str, Any], user_id: int) -> Contact:
    current = _require(conn, contact_id)
    contact = replace(current, **changes, updated_by_id=user_id)
    if contact.organization_id != current.organization_id:
        _organization(conn, contact.organization_id)
        # A deal's main contact has to work at the deal's organization.
        deals = DealRepository(conn).list(contact_id=contact_id)
        if deals:
            names = ", ".join(deal.name for deal in deals)
            raise ValidationFailed(
                {
                    "organization_id": f"This person is the main contact on {names}. "
                    "Change or clear the main contact there first."
                }
            )
    ContactRepository(conn).update(contact)
    return contact


def delete_impact(conn: Connection, contact_id: int) -> dict[str, int]:
    _require(conn, contact_id)
    return ContactRepository(conn).delete_impact(contact_id)


def delete_contact(conn: Connection, contact_id: int) -> None:
    _require(conn, contact_id)
    ContactRepository(conn).delete(contact_id)
