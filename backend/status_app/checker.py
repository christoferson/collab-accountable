"""Checks each service on a timer and opens and closes incidents."""

import asyncio
import logging
import time
from dataclasses import asdict, dataclass
from datetime import datetime

import httpx
from sqlalchemy import Engine

from . import db
from .config import Service

TIMEOUT_SECONDS = 10.0
log = logging.getLogger("uvicorn.error")


@dataclass(frozen=True)
class Result:
    checked_at: datetime
    page_ok: bool
    page_ms: int | None
    api_ok: bool
    api_ms: int | None

    @property
    def ok(self) -> bool:
        return self.page_ok and self.api_ok


async def check_address(client: httpx.AsyncClient, url: str, timeout: float = TIMEOUT_SECONDS) -> tuple[bool, int | None]:
    """An address answers when it returns any status below 500 in time (a 401 counts)."""
    started = time.perf_counter()
    try:
        async with asyncio.timeout(timeout):
            response = await client.get(url)
    except (httpx.HTTPError, TimeoutError):
        return False, None
    elapsed = round((time.perf_counter() - started) * 1000)
    return response.status_code < 500, elapsed


async def check_service(client: httpx.AsyncClient, service: Service, timeout: float = TIMEOUT_SECONDS) -> Result:
    checked_at = db.utc_now()
    (page_ok, page_ms), (api_ok, api_ms) = await asyncio.gather(
        check_address(client, service.page_url, timeout), check_address(client, service.api_url, timeout)
    )
    return Result(checked_at, page_ok, page_ms, api_ok, api_ms)


def record_result(engine: Engine, service_id: str, result: Result) -> None:
    """Stores a check. The first failure opens an incident and the next success closes it."""
    with engine.begin() as conn:
        db.insert_check(conn, service_id=service_id, ok=result.ok, **asdict(result))
        incident = db.open_incident(conn, service_id)
        if not result.ok and incident is None:
            db.insert_incident(conn, service_id, result.checked_at)
        elif result.ok and incident is not None:
            db.close_incident(conn, incident.id, result.checked_at)


async def watch(engine: Engine, client: httpx.AsyncClient, service: Service, interval: float) -> None:
    loop = asyncio.get_running_loop()
    while True:
        started = loop.time()
        try:
            result = await check_service(client, service)
            await asyncio.to_thread(record_result, engine, service.id, result)
        except Exception:
            # One failed round must not end the checking of this service.
            log.exception("Could not check or record %s", service.id)
        await asyncio.sleep(max(0.0, interval - (loop.time() - started)))


async def run_scheduler(engine: Engine, services: list[Service], interval: float) -> None:
    """One loop per service, so a slow service never delays the others."""
    async with httpx.AsyncClient(trust_env=False) as client:
        await asyncio.gather(*(watch(engine, client, service, interval) for service in services))
