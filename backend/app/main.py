from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from backend.app import config
from backend.app.db.engine import make_engine
from backend.app.db.migrate import upgrade_to_head
from backend.app.routers import health


def create_app(database_url: str | None = None) -> FastAPI:
    url = database_url or config.database_url()

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        engine = make_engine(url)
        upgrade_to_head(url)
        app.state.engine = engine
        yield
        engine.dispose()

    app = FastAPI(title="Accountable", lifespan=lifespan)
    app.include_router(health.router, prefix="/api")
    return app
