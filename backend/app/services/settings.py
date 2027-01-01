from typing import Any

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.entities import CompanySettings
from backend.app.repositories.settings import SettingsRepository
from backend.app.services.authors import UNKNOWN, names_by_id


def _view(conn: Connection, saved: CompanySettings) -> dict[str, Any]:
    changed_by = None if saved.updated_at is None else names_by_id(conn).get(saved.updated_by_id, UNKNOWN)
    return {
        "company_name": saved.company_name,
        "cold_after_days": saved.cold_after_days,
        "changed_by": changed_by,
        "changed_at": saved.updated_at,
    }


def read_settings(conn: Connection) -> dict[str, Any]:
    return _view(conn, SettingsRepository(conn).get())


def save_settings(conn: Connection, data: dict[str, Any], user_id: int) -> dict[str, Any]:
    saved = CompanySettings(**data, updated_by_id=user_id, updated_at=clock.now())
    SettingsRepository(conn).update(saved)
    return _view(conn, saved)
