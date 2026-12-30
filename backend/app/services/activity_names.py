from sqlalchemy.engine import Connection

from backend.app.domain.entities import Activity
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.deals import DealRepository
from backend.app.services.authors import UNKNOWN, names_by_id


def names_for(conn: Connection, items: list[Activity]) -> list[tuple[Activity, str | None, str | None, str]]:
    """Each activity with the name of its contact and of its deal, when it has them, and of who added it."""
    contacts = {contact.id: contact.name for contact in ContactRepository(conn).list()}
    deals = {deal.id: deal.name for deal in DealRepository(conn).list()}
    people = names_by_id(conn)
    return [
        (item, contacts.get(item.contact_id), deals.get(item.deal_id), people.get(item.created_by_id, UNKNOWN))
        for item in items
    ]
