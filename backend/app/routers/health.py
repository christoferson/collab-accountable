from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.engine import Connection

from backend.app.db.engine import get_connection
from backend.app.schemas.health import Health

router = APIRouter(tags=["health"])


@router.get("/health", response_model=Health)
def read_health(conn: Connection = Depends(get_connection)) -> Health:
    conn.execute(select(1))
    return Health(status="ok", database="ok")
