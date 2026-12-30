from dataclasses import replace

from sqlalchemy import delete, func, insert, select, update
from sqlalchemy.engine import Connection, Row

from backend.app.db.tables import activities, contacts, deals
from backend.app.domain.entities import Contact, ContactStatus
from backend.app.repositories._convert import from_db, to_db


def _entity(row: Row) -> Contact:
    return Contact(
        id=row.id,
        name=row.name,
        email=row.email,
        phone=row.phone,
        job_title=row.job_title,
        status=ContactStatus(row.status),
        organization_id=row.organization_id,
        created_at=from_db(row.created_at),
        created_by_id=row.created_by_id,
        updated_by_id=row.updated_by_id,
    )


class ContactRepository:
    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def get(self, contact_id: int) -> Contact | None:
        row = self.conn.execute(select(contacts).where(contacts.c.id == contact_id)).first()
        return _entity(row) if row else None

    def list(self, organization_id: int | None = None) -> list[Contact]:
        query = select(contacts).order_by(contacts.c.id)
        if organization_id is not None:
            query = query.where(contacts.c.organization_id == organization_id)
        return [_entity(row) for row in self.conn.execute(query)]

    def add(self, contact: Contact) -> Contact:
        values = {
            "name": contact.name,
            "email": contact.email,
            "phone": contact.phone,
            "job_title": contact.job_title,
            "status": contact.status.value,
            "organization_id": contact.organization_id,
            "created_at": to_db(contact.created_at),
            "created_by_id": contact.created_by_id,
            "updated_by_id": contact.updated_by_id,
        }
        new_id = self.conn.execute(insert(contacts).values(**values).returning(contacts.c.id)).scalar_one()
        return replace(contact, id=new_id)

    def update(self, contact: Contact) -> None:
        self.conn.execute(
            update(contacts)
            .where(contacts.c.id == contact.id)
            .values(
                name=contact.name,
                email=contact.email,
                phone=contact.phone,
                job_title=contact.job_title,
                status=contact.status.value,
                organization_id=contact.organization_id,
                updated_by_id=contact.updated_by_id,
            )
        )

    def delete(self, contact_id: int) -> None:
        """The database removes their activities and clears them as main contact on deals."""
        self.conn.execute(delete(contacts).where(contacts.c.id == contact_id))

    def delete_impact(self, contact_id: int) -> dict[str, int]:
        activity_count = self.conn.execute(
            select(func.count()).select_from(activities).where(activities.c.contact_id == contact_id)
        ).scalar_one()
        cleared = self.conn.execute(
            select(func.count()).select_from(deals).where(deals.c.contact_id == contact_id)
        ).scalar_one()
        return {"activities": activity_count, "deals_cleared": cleared}
