from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.engine import make_url
from starlette.middleware.trustedhost import TrustedHostMiddleware

from backend.app import clock, config
from backend.app.auth.current_user import require_token, require_user
from backend.app.auth.test_sign_in import TestSignIn
from backend.app.auth.tokens import (
    InvalidToken,
    SignInUnavailable,
    TokenVerifier,
    refusing_verifier,
    supabase_verifier,
)
from backend.app.built_app import serve_built_app
from backend.app.copilot.model import ModelFailed
from backend.app.db.engine import make_engine
from backend.app.db.migrate import is_new_database, upgrade_to_head
from backend.app.domain.errors import Conflict, NotFound, ValidationFailed
from backend.app.routers import (
    activities,
    contacts,
    copilot,
    dashboard,
    deals,
    health,
    insights,
    me,
    organizations,
    test_sign_in,
)
from backend.app.routers import config as config_router
from backend.app.seed.data import seed_database


def _field_message(error: dict) -> str:
    """Plain words for the most common request problems."""
    if error["type"] in ("missing", "string_too_short"):
        return "This is required."
    kind = error["type"]
    if kind == "string_too_long":
        return f"Use {error['ctx']['max_length']} characters or fewer."
    if kind == "greater_than_equal":
        return f"Enter {error['ctx']['ge']} or more."
    if kind == "less_than_equal":
        return f"Enter {error['ctx']['le']} or less."
    if kind.startswith("int_"):
        return "Enter a whole number."
    if kind.startswith(("date", "datetime")):
        return "Enter a valid date."
    if kind == "enum":
        return "Choose one of the listed options."
    return error["msg"].removeprefix("Value error, ")


def _register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(InvalidToken)
    async def signed_out(_request: Request, _error: InvalidToken) -> JSONResponse:
        return JSONResponse(status_code=401, content={"message": "Sign in to continue."})

    @app.exception_handler(SignInUnavailable)
    async def sign_in_unavailable(_request: Request, _error: SignInUnavailable) -> JSONResponse:
        # Not a 401, which would sign the person out for a problem that is not theirs.
        return JSONResponse(status_code=503, content={"message": "Could not reach the sign-in service. Try again."})

    @app.exception_handler(ValidationFailed)
    async def validation_failed(_request: Request, error: ValidationFailed) -> JSONResponse:
        return JSONResponse(status_code=422, content={"errors": error.errors})

    @app.exception_handler(RequestValidationError)
    async def request_invalid(_request: Request, error: RequestValidationError) -> JSONResponse:
        errors: dict[str, str] = {}
        for item in error.errors():
            field = str(item["loc"][-1]) if len(item["loc"]) > 1 else "body"
            errors.setdefault(field, _field_message(item))
        return JSONResponse(status_code=422, content={"errors": errors})

    @app.exception_handler(NotFound)
    async def not_found(_request: Request, error: NotFound) -> JSONResponse:
        return JSONResponse(status_code=404, content={"message": error.message})

    @app.exception_handler(ModelFailed)
    async def model_failed(_request: Request, error: ModelFailed) -> JSONResponse:
        return JSONResponse(status_code=error.status, content={"message": error.message})

    @app.exception_handler(Conflict)
    async def conflict(_request: Request, error: Conflict) -> JSONResponse:
        return JSONResponse(status_code=409, content={"message": error.message})


def _check_test_sign_in_is_safe(url: str) -> None:
    """The test sign-in lets anyone in, so it is only for a local database that only this computer can reach."""
    if make_url(url).get_backend_name() != "sqlite" or config.host() != "127.0.0.1":
        raise RuntimeError(
            "ACCOUNTABLE_TEST_SIGN_IN only works with a SQLite database on 127.0.0.1. Unset it, or change the settings."
        )


def _set_up_sign_in(app: FastAPI, url: str, verifier: TokenVerifier | None) -> None:
    if config.test_sign_in():
        _check_test_sign_in_is_safe(url)
        app.state.test_sign_in = TestSignIn()
        app.state.verifier = app.state.test_sign_in.verifier
        app.include_router(test_sign_in.router, prefix="/api")
    elif verifier is not None:
        app.state.verifier = verifier
    elif config.supabase_url():
        app.state.verifier = supabase_verifier(config.supabase_url())
    else:
        app.state.verifier = refusing_verifier()


def create_app(
    database_url: str | None = None, verifier: TokenVerifier | None = None, app_dir: Path | None = None
) -> FastAPI:
    """`verifier` stands in for Supabase in tests, and `app_dir` for the built frontend."""
    url = database_url or config.database_url()
    app_dir = app_dir or config.app_dir()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
        is_new = is_new_database(url)
        upgrade_to_head(url)
        engine = make_engine(url)
        if is_new and config.seed_new_database():
            with engine.begin() as conn:
                seed_database(conn, clock.today())
        app.state.engine = engine
        yield
        engine.dispose()

    # The built app serves no interactive API pages and no description of the API.
    app = FastAPI(
        title="Accountable",
        lifespan=lifespan,
        docs_url=None if app_dir else "/docs",
        redoc_url=None if app_dir else "/redoc",
        openapi_url=None if app_dir else "/openapi.json",
    )
    # Refusing any other Host header stops a web page from reaching the app through a name that an attacker points at 127.0.0.1 (DNS rebinding).
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=config.allowed_hosts())
    _register_error_handlers(app)
    _set_up_sign_in(app, url, verifier)
    app.include_router(health.router, prefix="/api")
    app.include_router(config_router.router, prefix="/api")
    # Every other router needs a signed-in person.
    for module in (me, organizations, contacts, deals, activities, dashboard, insights):
        app.include_router(module.router, prefix="/api", dependencies=[require_user])
    # The Copilot waits on a model, so it holds no database connection. Its tools call the routes above.
    app.include_router(copilot.router, prefix="/api", dependencies=[require_token])
    if app_dir:
        serve_built_app(app, app_dir)
    return app
