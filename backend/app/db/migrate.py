from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine, func, inspect, select, text

from backend.app.db.engine import ensure_database_directory

MIGRATIONS_DIR = Path(__file__).resolve().parent / "migrations"


def alembic_config(url: str) -> Config:
    config = Config()
    config.set_main_option("script_location", str(MIGRATIONS_DIR))
    config.set_main_option("sqlalchemy.url", url.replace("%", "%%"))
    return config


def is_new_database(url: str) -> bool:
    """A database is new until Alembic has recorded a migration in it."""
    ensure_database_directory(url)
    engine = create_engine(url)
    try:
        if not inspect(engine).has_table("alembic_version"):
            return True
        with engine.connect() as conn:
            return conn.scalar(select(func.count()).select_from(text("alembic_version"))) == 0
    finally:
        engine.dispose()


def upgrade_to_head(url: str) -> None:
    ensure_database_directory(url)
    command.upgrade(alembic_config(url), "head")
