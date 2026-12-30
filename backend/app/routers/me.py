from fastapi import APIRouter

from backend.app.auth.current_user import CurrentUser
from backend.app.schemas.me import Me

router = APIRouter(tags=["me"])


@router.get("/me", response_model=Me)
def read_me(user: CurrentUser) -> Me:
    return Me(name=user.display_name, email=user.email, initials=user.initials)
