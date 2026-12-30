from fastapi import APIRouter

from backend.app.db.engine import DbConnection
from backend.app.schemas.insights import Forecast
from backend.app.services import insights as service

router = APIRouter(prefix="/insights", tags=["insights"])


@router.get("/forecast", response_model=Forecast)
def read_forecast(conn: DbConnection) -> dict:
    return service.build_forecast(conn)
