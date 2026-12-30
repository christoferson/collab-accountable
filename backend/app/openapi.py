"""Prints the API description as JSON. `npm run api:types` turns it into frontend types."""

import json
import os
import sys

from backend.app.main import create_app


def main() -> None:
    # The description is of the real app, whatever the environment says.
    os.environ.pop("ACCOUNTABLE_TEST_SIGN_IN", None)
    os.environ.pop("ACCOUNTABLE_SERVE_APP", None)
    # The in-memory URL is never used: the description is built without starting the app.
    schema = create_app("sqlite://").openapi()
    sys.stdout.write(json.dumps(schema, indent=2, sort_keys=True) + "\n")


if __name__ == "__main__":
    main()
