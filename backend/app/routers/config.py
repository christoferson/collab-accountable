from fastapi import APIRouter

from backend.app import config
from backend.app.schemas.config import BrowserConfig

router = APIRouter(tags=["config"])


@router.get("/config", response_model=BrowserConfig)
def read_config() -> BrowserConfig:
    """What the browser needs before anyone has signed in. Nothing here is secret."""
    if config.test_sign_in():
        return BrowserConfig(supabase_url="", supabase_publishable_key="", test_sign_in=True)
    return BrowserConfig(
        supabase_url=config.supabase_url(),
        supabase_publishable_key=config.supabase_publishable_key(),
        test_sign_in=False,
    )
