import os
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]


def host() -> str:
    """This computer only, unless the deployed service says otherwise."""
    return os.environ.get("ACCOUNTABLE_HOST", "127.0.0.1")


def port() -> int:
    """Render says which port to use in PORT."""
    return int(os.environ.get("ACCOUNTABLE_PORT") or os.environ.get("PORT") or "8000")


def allowed_hosts() -> list[str]:
    """This computer, and on Render the service's own host name, which Render puts in the environment."""
    render = os.environ.get("RENDER_EXTERNAL_HOSTNAME")
    return ["127.0.0.1", "localhost", *([render] if render else [])]


def app_dir() -> Path | None:
    """The built frontend, when this server is to serve it as well as the API (`npm start`)."""
    return REPO_ROOT / "frontend" / "dist" if os.environ.get("ACCOUNTABLE_SERVE_APP") == "1" else None


def database_url() -> str:
    url = os.environ.get("DATABASE_URL")
    if url:
        return url
    return f"sqlite:///{(REPO_ROOT / 'data' / 'accountable.db').as_posix()}"


def supabase_url() -> str:
    return os.environ.get("SUPABASE_URL", "").rstrip("/")


def supabase_publishable_key() -> str:
    return os.environ.get("SUPABASE_PUBLISHABLE_KEY", "")


def test_sign_in() -> bool:
    """Sign in as a made-up teammate, without Supabase. For development and tests only."""
    return os.environ.get("ACCOUNTABLE_TEST_SIGN_IN") == "1"


def openrouter_key() -> str:
    return os.environ.get("OPENROUTER_API_KEY", "").strip()


def openrouter_model() -> str:
    return os.environ.get("OPENROUTER_MODEL", "").strip() or "openrouter/free"


def model_is_free(model: str) -> bool:
    """The Copilot must cost nothing, so only OpenRouter's free router and free variants are ever asked."""
    return model == "openrouter/free" or model.endswith(":free")


def openrouter_url() -> str:
    """Tests point this at a stand-in. Honoured only with the test sign-in, so a deployed key can't be sent elsewhere."""
    stand_in = os.environ.get("ACCOUNTABLE_OPENROUTER_URL")
    return stand_in if stand_in and test_sign_in() else "https://openrouter.ai/api/v1"


def seed_new_database() -> bool:
    """A new database is filled with sample data. Tests turn this off with ACCOUNTABLE_SEED=0."""
    return os.environ.get("ACCOUNTABLE_SEED", "1") != "0"
