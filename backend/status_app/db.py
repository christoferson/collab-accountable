"""Tables and queries. Times are stored as naive UTC."""

from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import (
    Boolean,
    Column,
    Connection,
    DateTime,
    Engine,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    create_engine,
    func,
    insert,
    select,
    update,
)

metadata = MetaData()

checks = Table(
    "checks",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("service_id", String, nullable=False),
    Column("checked_at", DateTime, nullable=False),
    Column("ok", Boolean, nullable=False),
    Column("page_ok", Boolean, nullable=False),
    Column("page_ms", Integer),
    Column("api_ok", Boolean, nullable=False),
    Column("api_ms", Integer),
    Index("ix_checks_service_time", "service_id", "checked_at"),
)

incidents = Table(
    "incidents",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("service_id", String, nullable=False),
    Column("started_at", DateTime, nullable=False),
    Column("ended_at", DateTime),
)


def utc_now() -> datetime:
    return datetime.now(UTC).replace(tzinfo=None)


def open_database(path: Path) -> Engine:
    path.parent.mkdir(parents=True, exist_ok=True)
    engine = create_engine(f"sqlite:///{path}", connect_args={"timeout": 30})
    metadata.create_all(engine)
    return engine


def insert_check(conn: Connection, **values) -> None:
    conn.execute(insert(checks).values(**values))


def open_incident(conn: Connection, service_id: str):
    query = select(incidents).where(incidents.c.service_id == service_id, incidents.c.ended_at.is_(None))
    return conn.execute(query).first()


def insert_incident(conn: Connection, service_id: str, started_at: datetime) -> None:
    conn.execute(insert(incidents).values(service_id=service_id, started_at=started_at))


def close_incident(conn: Connection, incident_id: int, ended_at: datetime) -> None:
    conn.execute(update(incidents).where(incidents.c.id == incident_id).values(ended_at=ended_at))


def latest_check(conn: Connection, service_id: str):
    query = select(checks).where(checks.c.service_id == service_id).order_by(checks.c.checked_at.desc()).limit(1)
    return conn.execute(query).first()


def daily_counts(conn: Connection, service_id: str, since: datetime):
    """Rows of (local date as YYYY-MM-DD, checks made, successful checks)."""
    day = func.date(checks.c.checked_at, "localtime")
    query = (
        select(day.label("day"), func.count().label("total"), func.sum(checks.c.ok, type_=Integer).label("successful"))
        .where(checks.c.service_id == service_id, checks.c.checked_at >= since)
        .group_by(day)
    )
    return conn.execute(query).all()


def hourly_response_times(conn: Connection, service_id: str, since: datetime):
    """Rows of (UTC hour, average page milliseconds, average API milliseconds)."""
    hour = func.strftime("%Y-%m-%dT%H:00:00", checks.c.checked_at)
    query = (
        select(hour.label("hour"), func.avg(checks.c.page_ms).label("page_ms"), func.avg(checks.c.api_ms).label("api_ms"))
        .where(checks.c.service_id == service_id, checks.c.checked_at >= since)
        .group_by(hour)
    )
    return conn.execute(query).all()


def all_incidents(conn: Connection):
    return conn.execute(select(incidents).order_by(incidents.c.started_at.desc())).all()
