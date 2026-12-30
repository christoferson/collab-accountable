"""The JSON API. The checker runs while the app is running."""

import asyncio
import contextlib
import os
import signal
import threading
from contextlib import asynccontextmanager
from datetime import datetime, timedelta

from fastapi import FastAPI, Request
from sqlalchemy import Connection, Engine

from . import checker, db, sample, uptime
from .config import Service, check_interval, database_path, load_services

CHART_HOURS = 7 * 24


def open_and_seed(services: list[Service]) -> Engine:
    path = database_path()
    new = not path.exists()
    engine = db.open_database(path)
    if new:
        sample.fill(engine, services)
    return engine


def iso(utc: datetime | None) -> str | None:
    return utc.isoformat(timespec="seconds") + "Z" if utc else None


def current_status(latest, now: datetime, interval: float) -> str:
    # A result this old says nothing about the service now.
    if latest is None or now - latest.checked_at > timedelta(seconds=max(3 * interval, 30)):
        return "no_data"
    return "operational" if latest.ok else "down"


def response_times(conn: Connection, service_id: str, now: datetime) -> list[dict]:
    """Hourly averages for the last 7 days. Hours without checks are left empty."""
    first = now.replace(minute=0, second=0, microsecond=0) - timedelta(hours=CHART_HOURS - 1)
    rows = {row.hour: row for row in db.hourly_response_times(conn, service_id, first)}
    points = []
    for offset in range(CHART_HOURS):
        hour = first + timedelta(hours=offset)
        row = rows.get(hour.isoformat(timespec="seconds"))
        points.append(
            {
                "time": iso(hour),
                "page_ms": None if row is None or row.page_ms is None else round(row.page_ms),
                "api_ms": None if row is None or row.api_ms is None else round(row.api_ms),
            }
        )
    return points


def service_report(conn: Connection, service: Service, now: datetime, interval: float) -> dict:
    latest = db.latest_check(conn, service.id)
    days = uptime.daily_uptime(conn, service.id, now)
    made = sum(day["checks"] for day in days)
    return {
        "id": service.id,
        "name": service.name,
        "status": current_status(latest, now, interval),
        "checked_at": iso(latest.checked_at) if latest else None,
        "uptime": sum(day["successful"] for day in days) / made if made else None,
        "days": days,
        "response_times": response_times(conn, service.id, now),
    }


def incident_report(conn: Connection, services: list[Service], now: datetime) -> list[dict]:
    names = {service.id: service.name for service in services}
    return [
        {
            "id": row.id,
            "service_id": row.service_id,
            "service_name": names[row.service_id],
            "started_at": iso(row.started_at),
            "ended_at": iso(row.ended_at),
            "duration_seconds": int(((row.ended_at or now) - row.started_at).total_seconds()),
        }
        for row in db.all_incidents(conn)
        if row.service_id in names
    ]


def stop_when_input_closes() -> None:
    """For `npm run dev`: shuts the server down once the script that started it is gone."""

    def wait() -> None:
        with contextlib.suppress(OSError):
            while os.read(0, 1024):
                pass
        signal.raise_signal(signal.SIGINT)

    threading.Thread(target=wait, daemon=True).start()


@asynccontextmanager
async def lifespan(app: FastAPI):
    if os.environ.get("STATUS_STOP_ON_STDIN_CLOSE"):
        stop_when_input_closes()
    services = load_services()
    engine = open_and_seed(services)
    app.state.services, app.state.engine = services, engine
    task = asyncio.create_task(checker.run_scheduler(engine, services, check_interval()))
    yield
    task.cancel()
    with contextlib.suppress(asyncio.CancelledError):
        await task
    engine.dispose()


app = FastAPI(title="Accountable Status", lifespan=lifespan)


@app.get("/api/health")
def health() -> dict:
    return {"ok": True}


@app.get("/api/status")
def status(request: Request) -> dict:
    services, engine = request.app.state.services, request.app.state.engine
    now = db.utc_now()
    with engine.connect() as conn:
        return {
            "services": [service_report(conn, service, now, check_interval()) for service in services],
            "incidents": incident_report(conn, services, now),
        }
