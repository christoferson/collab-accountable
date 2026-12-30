from dataclasses import replace

from sqlalchemy import delete, func, insert, select, update
from sqlalchemy.engine import Connection, Row

from backend.app.db.tables import activities, contacts, deals, organizations
from backend.app.domain.entities import Organization
from backend.app.repositories._convert import from_db, to_db


def _entity(row: Row) -> Organization:
    return Organization(
        id=row.id,
        name=row.name,
        website=row.website,
        industry=row.industry,
        notes=row.notes,
        created_at=from_db(row.created_at),
        created_by_id=row.created_by_id,
        updated_by_id=row.updated_by_id,
    )


class OrganizationRepository:
    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def get(self, organization_id: int) -> Organization | None:
        row = self.conn.execute(select(organizations).where(organizations.c.id == organization_id)).first()
        return _entity(row) if row else None

    def list(self) -> list[Organization]:
        rows = self.conn.execute(select(organizations).order_by(organizations.c.id))
        return [_entity(row) for row in rows]

    def counts(self) -> dict[int, tuple[int, int]]:
        """Contact count and deal count for each organization that has any."""
        result: dict[int, list[int]] = {}
        for index, table in enumerate((contacts, deals)):
            rows = self.conn.execute(select(table.c.organization_id, func.count()).group_by(table.c.organization_id))
            for organization_id, count in rows:
                result.setdefault(organization_id, [0, 0])[index] = count
        return {key: (value[0], value[1]) for key, value in result.items()}

    def add(self, organization: Organization) -> Organization:
        values = {
            "name": organization.name,
            "website": organization.website,
            "industry": organization.industry,
            "notes": organization.notes,
            "created_at": to_db(organization.created_at),
            "created_by_id": organization.created_by_id,
            "updated_by_id": organization.updated_by_id,
        }
        new_id = self.conn.execute(insert(organizations).values(**values).returning(organizations.c.id)).scalar_one()
        return replace(organization, id=new_id)

    def update(self, organization: Organization) -> None:
        self.conn.execute(
            update(organizations)
            .where(organizations.c.id == organization.id)
            .values(
                name=organization.name,
                website=organization.website,
                industry=organization.industry,
                notes=organization.notes,
                updated_by_id=organization.updated_by_id,
            )
        )

    def delete(self, organization_id: int) -> None:
        """The database removes the contacts, deals and activities that belong to it."""
        self.conn.execute(delete(organizations).where(organizations.c.id == organization_id))

    def delete_impact(self, organization_id: int) -> dict[str, int]:
        contact_count = self.conn.execute(
            select(func.count()).select_from(contacts).where(contacts.c.organization_id == organization_id)
        ).scalar_one()
        deal_ids = select(deals.c.id).where(deals.c.organization_id == organization_id)
        contact_ids = select(contacts.c.id).where(contacts.c.organization_id == organization_id)
        deal_count = self.conn.execute(
            select(func.count()).select_from(deals).where(deals.c.organization_id == organization_id)
        ).scalar_one()
        activity_count = self.conn.execute(
            select(func.count())
            .select_from(activities)
            .where(activities.c.deal_id.in_(deal_ids) | activities.c.contact_id.in_(contact_ids))
        ).scalar_one()
        return {"contacts": contact_count, "deals": deal_count, "activities": activity_count}
