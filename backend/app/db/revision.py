"""Writes a new migration from the table definitions: `npm run db:revision -- "message"`."""

import sys

from alembic import command

from backend.app import config
from backend.app.db.migrate import alembic_config, upgrade_to_head


def main() -> None:
    if len(sys.argv) < 2 or not sys.argv[1].strip():
        sys.exit('Give the migration a message, for example: npm run db:revision -- "add invoices"')
    url = config.database_url()
    upgrade_to_head(url)
    command.revision(alembic_config(url), message=sys.argv[1], autogenerate=True)


if __name__ == "__main__":
    main()
