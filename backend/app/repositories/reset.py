from sqlalchemy import delete
from sqlalchemy.engine import Connection

from backend.app.db.tables import activities, contacts, deals, organizations


def delete_all_data(conn: Connection) -> None:
    """Empties the record tables, children first. The people stay. Used by the seed script."""
    for table in (activities, deals, contacts, organizations):
        conn.execute(delete(table))
