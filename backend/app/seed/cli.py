"""`npm run seed`: upgrades the database, empties the tables and refills them with the sample data."""

from backend.app import clock, config
from backend.app.db.engine import make_engine
from backend.app.db.migrate import upgrade_to_head
from backend.app.seed.data import seed_database


def main() -> None:
    url = config.database_url()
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
