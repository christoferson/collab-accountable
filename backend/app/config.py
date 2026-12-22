import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]

# The backend only listens on this computer. There is no sign-in yet.
HOST = "127.0.0.1"


def port() -> int:
    return int(os.environ.get("ACCOUNTABLE_PORT", "8000"))


def database_url() -> str:
    url = os.environ.get("ACCOUNTABLE_DATABASE_URL")
    if url:
        return url
    return f"sqlite:///{(REPO_ROOT / 'data' / 'accountable.db').as_posix()}"


def seed_new_database() -> bool:
    """A new database is filled with sample data. Tests turn this off with ACCOUNTABLE_SEED=0."""
    return os.environ.get("ACCOUNTABLE_SEED", "1") != "0"
