"""Prints the API description as JSON. `npm run api:types` turns it into frontend types."""

import json
import sys

from backend.app.main import create_app


def main() -> None:
    # The in-memory URL is never used: the description is built without starting the app.
    schema = create_app("sqlite://").openapi()
    sys.stdout.write(json.dumps(schema, indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
