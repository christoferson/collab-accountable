from sqlalchemy.engine import Connection

from backend.app.domain.entities import User
from backend.app.repositories.users import UserRepository


def remember(conn: Connection, auth_id: str, email: str, name: str | None) -> User:
    """The person's row, added from their token the first time. Later only the email follows the token. People can
    change the name in their own token, so the name stays as it was first seen."""
    repo = UserRepository(conn)
    known = repo.find(auth_id)
    if known is not None:
        if known.email == email:
            return known
        name = known.name
    return repo.save(User(auth_id=auth_id, email=email, name=name))
