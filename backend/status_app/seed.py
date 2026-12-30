"""`npm run seed`: resets the database to the sample data, after asking."""

import sys

from . import db, sample
from .config import database_path, load_services


def main(arguments: list[str]) -> None:
    path = database_path()
    if "--yes" not in arguments:
        try:
            answer = input(f"This deletes all recorded checks and incidents in {path}. Reset to sample data? [y/N] ")
        except (EOFError, KeyboardInterrupt):
            answer = ""
        if answer.strip().lower() not in ("y", "yes"):
            print("Nothing changed.")
            return
    engine = db.open_database(path)
    sample.fill(engine, load_services())
    engine.dispose()
    print("The database now holds the sample data.")


if __name__ == "__main__":
    main(sys.argv[1:])
