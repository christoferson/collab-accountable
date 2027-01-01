from sqlalchemy import select, update
from sqlalchemy.engine import Connection

from backend.app.db.tables import settings
from backend.app.domain.entities import CompanySettings
from backend.app.repositories._convert import from_db, to_db


class SettingsRepository:
    """The one row of company settings. The migration adds it, so it is only read and updated."""

    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def get(self) -> CompanySettings:
        row = self.conn.execute(select(settings)).one()
        return CompanySettings(
            company_name=row.company_name,
            cold_after_days=row.cold_after_days,
            updated_by_id=row.updated_by_id,
            updated_at=from_db(row.updated_at) if row.updated_at else None,
        )

    def update(self, new: CompanySettings) -> None:
        self.conn.execute(
            update(settings).values(
                company_name=new.company_name,
                cold_after_days=new.cold_after_days,
                updated_by_id=new.updated_by_id,
                updated_at=to_db(new.updated_at),
            )
        )
