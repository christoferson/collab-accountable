"""The names of who added and who last changed a record."""

from typing import Any

from sqlalchemy.engine import Connection

from backend.app.repositories.users import UserRepository

# For records made before people signed in.
UNKNOWN = "Unknown"


def names_by_id(conn: Connection) -> dict[int | None, str]:
    return {user.id: user.display_name for user in UserRepository(conn).list()}


def authors_of(conn: Connection, record: Any) -> dict[str, str]:
    names = names_by_id(conn)
    return {
        "added_by": names.get(record.created_by_id, UNKNOWN),
        "changed_by": names.get(record.updated_by_id, UNKNOWN),
    }
