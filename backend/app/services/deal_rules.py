"""A rule that more than one deal use case needs. A shared helper, so that services never call each other."""

from sqlalchemy.engine import Connection

from backend.app.domain.entities import Deal
from backend.app.domain.errors import ValidationFailed
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.organizations import OrganizationRepository


def check_deal_references(conn: Connection, deal: Deal) -> None:
    """The organization and main contact exist, and the contact works at the organization."""
    if OrganizationRepository(conn).get(deal.organization_id) is None:
        raise ValidationFailed({"organization_id": "Choose an organization that exists."})
    if deal.contact_id is not None:
        contact = ContactRepository(conn).get(deal.contact_id)
        if contact is None:
            raise ValidationFailed({"contact_id": "Choose a contact that exists."})
        if contact.organization_id != deal.organization_id:
            raise ValidationFailed({"contact_id": "Choose someone who works at this deal's organization."})
