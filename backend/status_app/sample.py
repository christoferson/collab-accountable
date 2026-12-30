"""90 days of sample history: one check a minute, with incidents that match the failed checks."""

import random
from datetime import datetime, timedelta

from sqlalchemy import Engine, delete, insert

from . import db
from .config import Service
from .uptime import DAYS, local_date, start_of_local_day

# (days ago, hour of the day, minutes down). Up to 72 minutes leaves a day degraded; more makes it down.
OUTAGES = [(81, 9, 14), (67, 14, 190), (52, 3, 6), (38, 11, 45), (23, 16, 110), (12, 8, 3), (4, 13, 27)]


def fill(engine: Engine, services: list[Service], now: datetime | None = None) -> None:
    """Replaces everything recorded with the sample history."""
    now = now or db.utc_now()
    today = local_date(now)
    start = start_of_local_day(today - timedelta(days=DAYS - 1))
    outages = []
    for days_ago, hour, minutes in OUTAGES:
        began = start_of_local_day(today - timedelta(days=days_ago)) + timedelta(hours=hour)
        outages.append((began, began + timedelta(minutes=minutes)))

    with engine.begin() as conn:
        conn.execute(delete(db.checks))
        conn.execute(delete(db.incidents))
        for number, service in enumerate(services):
            randomness = random.Random(number)
            rows = []
            at = start
            while at < now:
                ok = not any(began <= at < ended for began, ended in outages)
                # Slightly slower during the day, with the odd spike.
                busy = 1.4 if 9 <= (at - start).seconds // 3600 < 18 else 1.0
                spike = 3 if randomness.random() < 0.002 else 1
                rows.append(
                    {
                        "service_id": service.id,
                        "checked_at": at,
                        "ok": ok,
                        "page_ok": ok,
                        "page_ms": round(randomness.gauss(42, 6) * busy * spike) if ok else None,
                        "api_ok": ok,
                        "api_ms": round(randomness.gauss(85, 12) * busy * spike) if ok else None,
                    }
                )
                at += timedelta(minutes=1)
            conn.execute(insert(db.checks), rows)
            conn.execute(
                insert(db.incidents),
                [{"service_id": service.id, "started_at": began, "ended_at": ended} for began, ended in outages],
            )
