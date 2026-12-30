from dataclasses import replace

from sqlalchemy import insert, select
from sqlalchemy.dialects import postgresql, sqlite
from sqlalchemy.engine import Connection, Row

from backend.app.db.tables import users
from backend.app.domain.entities import User


def _entity(row: Row) -> User:
    return User(id=row.id, auth_id=row.auth_id, email=row.email, name=row.name)


class UserRepository:
    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def find(self, auth_id: str) -> User | None:
        row = self.conn.execute(select(users).where(users.c.auth_id == auth_id)).first()
        return _entity(row) if row else None

    def find_without_sign_in(self, name: str) -> User | None:
        row = self.conn.execute(select(users).where(users.c.auth_id.is_(None), users.c.name == name)).first()
        return _entity(row) if row else None

    def list(self) -> list[User]:
        return [_entity(row) for row in self.conn.execute(select(users))]

    def add(self, user: User) -> User:
        values = {"auth_id": user.auth_id, "email": user.email, "name": user.name}
        new_id = self.conn.execute(insert(users).values(**values).returning(users.c.id)).scalar_one()
        return replace(user, id=new_id)

    def save(self, user: User) -> User:
        """Adds the person, or updates their email. One statement, so two first requests at once can't both add them."""
        dialect = postgresql if self.conn.dialect.name == "postgresql" else sqlite
        statement = (
            dialect.insert(users)
            .values(auth_id=user.auth_id, email=user.email, name=user.name)
            .on_conflict_do_update(index_elements=[users.c.auth_id], set_={"email": user.email})
            .returning(users.c.id)
        )
        return replace(user, id=self.conn.execute(statement).scalar_one())
