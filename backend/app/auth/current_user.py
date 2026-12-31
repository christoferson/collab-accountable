"""The signed-in person, taken from the checked token and from nothing else in the request."""

from typing import Annotated

from fastapi import Depends, Request

from backend.app.auth.tokens import Identity, InvalidToken
from backend.app.db.engine import DbConnection
from backend.app.domain.entities import User
from backend.app.services import users as user_service


def _identity(request: Request) -> Identity:
    scheme, _, token = request.headers.get("Authorization", "").partition(" ")
    if scheme.lower() != "bearer" or not token:
        raise InvalidToken
    return request.app.state.verifier.verify(token)


# The token is checked before a database connection is opened.
def _current_user(identity: Annotated[Identity, Depends(_identity)], conn: DbConnection) -> User:
    return user_service.remember(conn, identity.auth_id, identity.email, identity.name)


CurrentUser = Annotated[User, Depends(_current_user)]
require_user = Depends(_current_user)
# Checks who is asking without opening a database connection, for a route that waits on something slow.
require_token = Depends(_identity)
