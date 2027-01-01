from fastapi import APIRouter

from backend.app.auth.current_user import CurrentUser
from backend.app.db.engine import DbConnection
from backend.app.schemas.settings import SettingsBody, SettingsOut
from backend.app.services import settings as service

router = APIRouter(prefix="/settings", tags=["settings"])


@router.get("", response_model=SettingsOut)
def read_settings(conn: DbConnection) -> dict:
    return service.read_settings(conn)


@router.put("", response_model=SettingsOut)
def save_settings(body: SettingsBody, conn: DbConnection, user: CurrentUser) -> dict:
    return service.save_settings(conn, body.model_dump(), user.saved_id)
