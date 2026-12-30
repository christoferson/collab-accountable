"""The built app, as Render and `npm start` run it: one server for the screens and the API."""

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from backend.app import config
from backend.app.main import create_app
from backend.tests.signin import app_client

PAGE = "<!doctype html><title>Accountable</title>"


@pytest.fixture
def app_dir(tmp_path: Path) -> Path:
    """A stand-in for `frontend/dist`, with a file beside it that must stay out of reach."""
    built = tmp_path / "dist"
    (built / "assets").mkdir(parents=True)
    (built / "index.html").write_text(PAGE, encoding="utf-8")
    (built / "assets" / "app.js").write_text("run()", encoding="utf-8")
    (tmp_path / "secret.txt").write_text("secret", encoding="utf-8")
    return built


@pytest.fixture
def built(database_url: str, app_dir: Path, migrated_file: Path) -> Iterator[TestClient]:
    with app_client(database_url, app_dir=app_dir) as client:
        yield client


@pytest.mark.parametrize("address", ["/", "/deals/9", "/nowhere", "/docs", "/redoc", "/openapi.json", "/assets"])
def test_any_other_address_opens_the_app(built: TestClient, address: str) -> None:
    response = built.get(address)

    assert response.status_code == 200
    assert response.text == PAGE
    assert response.headers["cache-control"] == "no-cache"


def test_built_files_are_served(built: TestClient) -> None:
    response = built.get("/assets/app.js")

    assert response.text == "run()"
    assert "javascript" in response.headers["content-type"]


@pytest.mark.parametrize("address", ["/..%2Fsecret.txt", "/assets/..%2F..%2Fsecret.txt", "/%2E%2E/secret.txt"])
def test_nothing_outside_the_build_is_served(built: TestClient, address: str) -> None:
    assert "secret" not in built.get(address).text


def test_the_api_still_answers_and_an_unknown_api_address_is_not_a_page(built: TestClient) -> None:
    assert built.get("/api/health").status_code == 200
    assert built.get("/api/organizations").status_code == 200
    unknown = built.get("/api/nothing")

    assert unknown.status_code == 404
    assert unknown.json() == {"message": "Not found."}


def test_render_host_name_is_accepted_and_others_refused(
    database_url: str, app_dir: Path, migrated_file: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("RENDER_EXTERNAL_HOSTNAME", "accountable.onrender.com")
    with app_client(database_url, app_dir=app_dir) as client:
        assert client.get("/", headers={"host": "accountable.onrender.com"}).status_code == 200
        assert client.get("/", headers={"host": "other.onrender.com"}).status_code == 400


def test_a_missing_build_is_named(database_url: str, tmp_path: Path) -> None:
    with pytest.raises(RuntimeError, match="npm run build"):
        create_app(database_url, app_dir=tmp_path / "nothing")


def test_the_build_is_served_only_when_asked_for(monkeypatch: pytest.MonkeyPatch) -> None:
    assert config.app_dir() is None

    monkeypatch.setenv("ACCOUNTABLE_SERVE_APP", "1")

    assert config.app_dir() == config.REPO_ROOT / "frontend" / "dist"


def test_the_port_a_host_gives_is_used(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("PORT", "10000")
    assert config.port() == 10000

    monkeypatch.setenv("ACCOUNTABLE_PORT", "8100")
    assert config.port() == 8100


@pytest.mark.parametrize(
    "address", ["/%5C%5Cattacker.invalid%5Cshare%5Cx", "/%2F%2Fattacker.invalid/share/x"], ids=["backslash", "slash"]
)
def test_an_address_naming_another_computer_is_never_looked_up(
    built: TestClient, monkeypatch: pytest.MonkeyPatch, address: str
) -> None:
    looked_up: list[str] = []
    real = Path.resolve

    def resolve(path: Path, strict: bool = False) -> Path:
        if "attacker" in str(path):
            looked_up.append(str(path))
            return path
        return real(path, strict)

    monkeypatch.setattr(Path, "resolve", resolve)

    assert built.get(address).text == PAGE
    assert looked_up == []


def test_an_address_that_can_not_be_a_file_name_opens_the_app(built: TestClient) -> None:
    assert built.get("/%00").text == PAGE
