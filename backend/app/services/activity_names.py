from sqlalchemy.engine import Connection

from backend.app.domain.entities import Activity
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.deals import DealRepository


def names_for(conn: Connection, items: list[Activity]) -> list[tuple[Activity, str | None, str | None]]:
    """Each activity with the name of its contact and the name of its deal, when it has them."""
    contacts = {contact.id: contact.name for contact in ContactRepository(conn).list()}
    deals = {deal.id: deal.name for deal in DealRepository(conn).list()}
    return [(item, contacts.get(item.contact_id), deals.get(item.deal_id)) for item in items]
