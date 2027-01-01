from sqlalchemy import delete
from sqlalchemy.engine import Connection

from backend.app.db.tables import activities, contacts, deals, organizations
from backend.app.domain.entities import CompanySettings
from backend.app.repositories.settings import SettingsRepository


def delete_all_data(conn: Connection) -> None:
    """Empties the record tables, children first, and puts the company settings back. The people stay. Used by the
    seed script."""
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))
    SettingsRepository(conn).update(CompanySettings())
