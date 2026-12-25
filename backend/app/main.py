from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.middleware.trustedhost import TrustedHostMiddleware

from backend.app import clock, config
from backend.app.db.engine import make_engine
from backend.app.db.migrate import is_new_database, upgrade_to_head
from backend.app.domain.errors import Conflict, NotFound, ValidationFailed
from backend.app.routers import activities, contacts, dashboard, deals, health, organizations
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

    @app.exception_handler(Conflict)
    async def conflict(_request: Request, error: Conflict) -> JSONResponse:
        return JSONResponse(status_code=409, content={"message": error.message})


def create_app(database_url: str | None = None) -> FastAPI:
    url = database_url or config.database_url()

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

    app = FastAPI(title="Accountable", lifespan=lifespan)
    # The app has no login and listens on this computer only. Refusing any other Host header also stops a web page
    # from reaching it through a name that an attacker points at 127.0.0.1 (DNS rebinding).
    app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
    _register_error_handlers(app)
    app.include_router(health.router, prefix="/api")
    app.include_router(organizations.router, prefix="/api")
    app.include_router(contacts.router, prefix="/api")
    app.include_router(deals.router, prefix="/api")
    app.include_router(activities.router, prefix="/api")
    app.include_router(dashboard.router, prefix="/api")
    return app
