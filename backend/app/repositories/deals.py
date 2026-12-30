from dataclasses import replace

from sqlalchemy import delete, func, insert, select, update
from sqlalchemy.engine import Connection, Row

from backend.app.db.tables import activities, deals
from backend.app.domain.entities import Deal
from backend.app.domain.stages import Stage, stage_order
from backend.app.repositories._convert import from_db, to_db


def _entity(row: Row) -> Deal:
    return Deal(
        id=row.id,
        name=row.name,
        organization_id=row.organization_id,
        contact_id=row.contact_id,
        stage=Stage(row.stage),
        value=row.value,
        probability=row.probability,
        close_date=row.close_date,
        position=row.position,
        created_at=from_db(row.created_at),
        created_by_id=row.created_by_id,
        updated_by_id=row.updated_by_id,
    )


# Named here because inside the class, `list` means the method of that name.
DealIds = list[int]


class DealRepository:
    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def get(self, deal_id: int) -> Deal | None:
        row = self.conn.execute(select(deals).where(deals.c.id == deal_id)).first()
        return _entity(row) if row else None

    def list(self, organization_id: int | None = None, contact_id: int | None = None) -> list[Deal]:
        """Ordered by stage (New first), then by position within the stage."""
        query = select(deals).order_by(deals.c.position, deals.c.id)
        if organization_id is not None:
            query = query.where(deals.c.organization_id == organization_id)
        if contact_id is not None:
            query = query.where(deals.c.contact_id == contact_id)
        found = [_entity(row) for row in self.conn.execute(query)]
        return sorted(found, key=lambda deal: stage_order(deal.stage))

    def add_at_top(self, deal: Deal) -> Deal:
        """A new deal goes to position 0 of its stage, and the rest of the column moves down."""
        self.conn.execute(update(deals).where(deals.c.stage == deal.stage.value).values(position=deals.c.position + 1))
        values = {
            "name": deal.name,
            "organization_id": deal.organization_id,
            "contact_id": deal.contact_id,
            "stage": deal.stage.value,
            "value": deal.value,
            "probability": deal.probability,
            "close_date": deal.close_date,
            "position": 0,
            "created_at": to_db(deal.created_at),
            "created_by_id": deal.created_by_id,
            "updated_by_id": deal.updated_by_id,
        }
        new_id = self.conn.execute(insert(deals).values(**values).returning(deals.c.id)).scalar_one()
        return replace(deal, id=new_id, position=0)

    def add_at_end(self, deal: Deal) -> Deal:
        """Used by the sample data, which lists each column from the top down."""
        last = self.conn.scalar(select(func.max(deals.c.position)).where(deals.c.stage == deal.stage.value))
        position = 0 if last is None else last + 1
        values = {
            "name": deal.name,
            "organization_id": deal.organization_id,
            "contact_id": deal.contact_id,
            "stage": deal.stage.value,
            "value": deal.value,
            "probability": deal.probability,
            "close_date": deal.close_date,
            "position": position,
            "created_at": to_db(deal.created_at),
            "created_by_id": deal.created_by_id,
            "updated_by_id": deal.updated_by_id,
        }
        new_id = self.conn.execute(insert(deals).values(**values).returning(deals.c.id)).scalar_one()
        return replace(deal, id=new_id, position=position)

    def lock_all(self) -> None:
        """Makes another change to a deal wait until this request has finished, so two people moving or editing cards
        at once take turns.
        Rows are locked in id order so that two requests can't each wait for the other. SQLite has no row locks and
        needs none, as it lets only one request write at a time."""
        self.conn.execute(select(deals.c.id).order_by(deals.c.id).with_for_update())

    def column(self, stage: Stage) -> DealIds:
        """The ids in one stage, top first."""
        rows = self.conn.execute(
            select(deals.c.id).where(deals.c.stage == stage.value).order_by(deals.c.position, deals.c.id)
        )
        return [row.id for row in rows]

    def place_column(self, stage: Stage, ids: DealIds) -> None:
        """Puts these deals in this stage, numbered from 0 in the order given."""
        for position, deal_id in enumerate(ids):
            self.conn.execute(update(deals).where(deals.c.id == deal_id).values(stage=stage.value, position=position))

    def update(self, deal: Deal) -> None:
        """Saves the editable fields. Stage and position change only through `place_column`."""
        self.conn.execute(
            update(deals)
            .where(deals.c.id == deal.id)
            .values(
                name=deal.name,
                organization_id=deal.organization_id,
                contact_id=deal.contact_id,
                value=deal.value,
                probability=deal.probability,
                close_date=deal.close_date,
                updated_by_id=deal.updated_by_id,
            )
        )

    def delete(self, deal_id: int) -> None:
        """The database removes the deal's activities."""
        self.conn.execute(delete(deals).where(deals.c.id == deal_id))

    def delete_impact(self, deal_id: int) -> dict[str, int]:
        query = select(func.count()).select_from(activities).where(activities.c.deal_id == deal_id)
        count = self.conn.execute(query).scalar_one()
        return {"activities": count}
