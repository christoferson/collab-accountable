from fastapi import APIRouter

from backend.app.db.engine import DbConnection
from backend.app.schemas.insights import Forecast, GoingCold
from backend.app.services import insights as service

router = APIRouter(prefix="/insights", tags=["insights"])


@router.get("/forecast", response_model=Forecast)
def read_forecast(conn: DbConnection) -> dict:
    return service.build_forecast(conn)


@router.get("/going-cold", response_model=GoingCold)
def read_going_cold(conn: DbConnection) -> dict:
    return {"cold_after_days": service.COLD_AFTER_DAYS, "deals": service.going_cold(conn)}
