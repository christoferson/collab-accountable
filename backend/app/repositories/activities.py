from dataclasses import replace
from datetime import date, datetime

from sqlalchemy import delete, func, insert, select, update
from sqlalchemy.engine import Connection, Row

from backend.app.db.tables import activities, deals
from backend.app.domain.entities import Activity, ActivityType
from backend.app.repositories._convert import from_db, to_db


def _entity(row: Row) -> Activity:
    return Activity(
        id=row.id,
        type=ActivityType(row.type),
        contact_id=row.contact_id,
        deal_id=row.deal_id,
        description=row.description,
        occurred_at=from_db(row.occurred_at),
        follow_up_date=row.follow_up_date,
        done=bool(row.done),
        created_by_id=row.created_by_id,
        updated_by_id=row.updated_by_id,
    )


_NEWEST_FIRST = (activities.c.occurred_at.desc(), activities.c.id.desc())


class ActivityRepository:
    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def get(self, activity_id: int) -> Activity | None:
        row = self.conn.execute(select(activities).where(activities.c.id == activity_id)).first()
        return _entity(row) if row else None

    def for_deal(self, deal_id: int) -> list[Activity]:
        query = select(activities).where(activities.c.deal_id == deal_id).order_by(*_NEWEST_FIRST)
        return [_entity(row) for row in self.conn.execute(query)]

    def for_contact_and_their_deals(self, contact_id: int) -> list[Activity]:
        """A contact's own entries and the entries of the deals they are main contact on."""
        their_deals = select(deals.c.id).where(deals.c.contact_id == contact_id)
        query = (
            select(activities)
            .where((activities.c.contact_id == contact_id) | activities.c.deal_id.in_(their_deals))
            .order_by(*_NEWEST_FIRST)
        )
        return [_entity(row) for row in self.conn.execute(query)]

    def latest_by_deal(self, before: datetime) -> dict[int, datetime]:
        """When each deal's newest entry dated before `before` happened. A deal with no such entry is left out."""
        query = (
            select(activities.c.deal_id, func.max(activities.c.occurred_at))
            .where(activities.c.deal_id.is_not(None), activities.c.occurred_at < to_db(before))
            .group_by(activities.c.deal_id)
        )
        return {deal_id: from_db(latest) for deal_id, latest in self.conn.execute(query)}

    def open_follow_ups(self, last_day: date) -> list[Activity]:
        """Follow-ups not marked done, due on or before `last_day`, earliest first."""
        query = (
            select(activities)
            .where(
                activities.c.follow_up_date.is_not(None),
                activities.c.done.is_(False),
                activities.c.follow_up_date <= last_day,
            )
            .order_by(activities.c.follow_up_date, activities.c.id)
        )
        return [_entity(row) for row in self.conn.execute(query)]

    def overdue_count(self, today: date) -> int:
        query = (
            select(func.count())
            .select_from(activities)
            .where(
                activities.c.follow_up_date.is_not(None),
                activities.c.done.is_(False),
                activities.c.follow_up_date < today,
            )
        )
        return self.conn.execute(query).scalar_one()

    def recent(self, limit: int) -> list[Activity]:
        query = select(activities).order_by(*_NEWEST_FIRST).limit(limit)
        return [_entity(row) for row in self.conn.execute(query)]

    def add(self, activity: Activity) -> Activity:
        values = {
            "type": activity.type.value,
            "contact_id": activity.contact_id,
            "deal_id": activity.deal_id,
            "description": activity.description,
            "occurred_at": to_db(activity.occurred_at),
            "follow_up_date": activity.follow_up_date,
            "done": activity.done,
            "created_by_id": activity.created_by_id,
            "updated_by_id": activity.updated_by_id,
        }
        new_id = self.conn.execute(insert(activities).values(**values).returning(activities.c.id)).scalar_one()
        return replace(activity, id=new_id)

    def update(self, activity: Activity) -> None:
        self.conn.execute(
            update(activities)
            .where(activities.c.id == activity.id)
            .values(
                type=activity.type.value,
                description=activity.description,
                occurred_at=to_db(activity.occurred_at),
                follow_up_date=activity.follow_up_date,
                done=activity.done,
                updated_by_id=activity.updated_by_id,
            )
        )

    def delete(self, activity_id: int) -> None:
        self.conn.execute(delete(activities).where(activities.c.id == activity_id))
