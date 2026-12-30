import shutil
from pathlib import Path

from alembic import command
from alembic.config import Config
from alembic.runtime.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import create_engine, func, inspect, select, text
from sqlalchemy.engine import make_url

from backend.app.db.engine import ensure_database_directory, normalize_url

MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"


def alembic_config(url: str) -> Config:
    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS_DIR))
    config.set_main_option("sqlalchemy.url", normalize_url(url).replace("%", "%%"))
    return config


def is_new_database(url: str) -> bool:
    """A database is new until Alembic has recorded a migration in it."""
    ensure_database_directory(url)
    engine = create_engine(normalize_url(url))
    try:
        if not inspect(engine).has_table("alembic_version"):
            return True
        with engine.connect() as conn:
            return conn.scalar(select(func.count()).select_from(text("alembic_version"))) == 0
    finally:
        engine.dispose()


class MigrationFailed(RuntimeError):
    """The database could not be brought up to date. The message is written for the person running the app."""


def _sqlite_file(url: str) -> Path | None:
    parsed = make_url(url)
    if parsed.get_backend_name() != "sqlite" or not parsed.database or parsed.database == ":memory:":
        return None
    return Path(parsed.database)


def has_pending_migration(url: str) -> bool:
    """True when the database has been migrated before but is behind the newest migration. A new database is not."""
    engine = create_engine(normalize_url(url))
    try:
        with engine.connect() as conn:
            current = MigrationContext.configure(conn).get_current_revision()
    finally:
        engine.dispose()
    head = ScriptDirectory.from_config(alembic_config(url)).get_current_head()
    return current is not None and current != head


def backup_path(database_file: Path) -> Path:
    return database_file.with_name(database_file.name + ".bak")


def upgrade_to_head(url: str) -> None:
    """Brings the database up to date. An existing SQLite file is copied to <name>.bak first, because SQLite can't undo every table change."""
    ensure_database_directory(url)
    database_file = _sqlite_file(url)
    backup: Path | None = None
    if database_file is not None and database_file.exists() and has_pending_migration(url):
        backup = backup_path(database_file)
        shutil.copy2(database_file, backup)
    try:
        command.upgrade(alembic_config(url), "head")
    except Exception as error:
        where = (
            f" Your data was copied to {backup} before the change; put that file back to restore it." if backup else ""
        )
        raise MigrationFailed(f"The database could not be updated to the latest version.{where} ({error})") from error
