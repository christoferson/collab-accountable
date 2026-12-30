"""Daily uptime for the 90 bars. Days are in the local time of this computer."""

from datetime import UTC, date, datetime, time, timedelta

from sqlalchemy import Connection

from . import db

DAYS = 90


def local_date(utc: datetime) -> date:
    return utc.replace(tzinfo=UTC).astimezone().date()


def start_of_local_day(day: date) -> datetime:
    """Local midnight, as naive UTC."""
    return datetime.combine(day, time()).astimezone(UTC).replace(tzinfo=None)


def day_state(successful: int, total: int) -> str:
    if total == 0:
        return "no_data"
    if successful == total:
        return "operational"
    return "degraded" if successful * 100 >= total * 95 else "down"


def daily_uptime(conn: Connection, service_id: str, now: datetime) -> list[dict]:
    """The last 90 days, oldest first, ending today."""
    first = local_date(now) - timedelta(days=DAYS - 1)
    counts = {row.day: (row.successful, row.total) for row in db.daily_counts(conn, service_id, start_of_local_day(first))}
    days = []
    for offset in range(DAYS):
        day = (first + timedelta(days=offset)).isoformat()
        successful, total = counts.get(day, (0, 0))
        days.append(
            {
                "date": day,
                "state": day_state(successful, total),
                "uptime": successful / total if total else None,
                "checks": total,
                "successful": successful,
            }
        )
    return days
