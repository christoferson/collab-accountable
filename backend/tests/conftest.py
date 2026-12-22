from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app.main import create_app


@pytest.fixture
def database_url(tmp_path: Path) -> str:
    return f"sqlite:///{(tmp_path / 'test.db').as_posix()}"


@pytest.fixture
def client(database_url: str) -> Iterator[TestClient]:
    # The context manager runs startup, which migrates the temporary database.
    with TestClient(create_app(database_url)) as test_client:
        yield test_client
