from collections.abc import Iterator
from pathlib import Path
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy import create_engine, event
from sqlalchemy.engine import Connection, Engine, make_url


def ensure_database_directory(url: str) -> None:
    parsed = make_url(url)
    if parsed.get_backend_name() == "sqlite" and parsed.database not in (None, "", ":memory:"):
        Path(parsed.database).parent.mkdir(parents=True, exist_ok=True)


def make_engine(url: str) -> Engine:
    ensure_database_directory(url)
    parsed = make_url(url)
    if parsed.get_backend_name() != "sqlite":
        return create_engine(url)

    engine = create_engine(url, connect_args={"check_same_thread": False})

    @event.listens_for(engine, "connect")
    def switch_foreign_keys_on(dbapi_connection, _record) -> None:
        # SQLite ignores foreign keys unless this is set on every connection.
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    return engine


def get_connection(request: Request) -> Iterator[Connection]:
    """One connection and one transaction per request: commit on success, roll back on any error."""
    with request.app.state.engine.begin() as connection:
        yield connection


# scope="function" makes the commit happen before the response is sent, so a browser that refetches
# right after a change always sees it.
DbConnection = Annotated[Connection, Depends(get_connection, scope="function")]
