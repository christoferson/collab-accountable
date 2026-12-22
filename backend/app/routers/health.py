from fastapi import APIRouter
from sqlalchemy import select

from backend.app.db.engine import DbConnection
from backend.app.schemas.health import Health

router = APIRouter(tags=["health"])


@router.get("/health", response_model=Health)
def read_health(conn: DbConnection) -> Health:
    conn.execute(select(1))
    return Health(status="ok", database="ok")
