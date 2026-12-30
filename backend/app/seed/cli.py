"""`npm run seed`: upgrades the database, empties the tables and refills them with the sample data."""

import sys

from sqlalchemy.engine import make_url

from backend.app import clock, config
from backend.app.db.engine import make_engine
from backend.app.db.migrate import upgrade_to_head
from backend.app.seed.data import seed_database


def _confirm(url: str) -> None:
    """A shared database holds other people's work, so replacing it has to be asked for by name."""
    parsed = make_url(url)
    if parsed.get_backend_name() == "sqlite":
        return
    print(f"This replaces all the data in {parsed.render_as_string(hide_password=True)}")
    if input("Type yes to go on: ") != "yes":
        sys.exit("Nothing was changed.")


def main() -> None:
    url = config.database_url()
    _confirm(url)
    upgrade_to_head(url)
    engine = make_engine(url)
    try:
        with engine.begin() as conn:
            seed_database(conn, clock.today())
    finally:
        engine.dispose()
    print("Sample data loaded.")


if __name__ == "__main__":
    main()
