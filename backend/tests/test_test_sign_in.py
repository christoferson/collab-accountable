from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from backend.app.main import create_app


@pytest.fixture
def test_mode(database_url: str, monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setenv("ACCOUNTABLE_TEST_SIGN_IN", "1")
    monkeypatch.setenv("ACCOUNTABLE_SEED", "0")
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.invalid")
    with TestClient(create_app(database_url), base_url="http://127.0.0.1") as client:
        yield client


@pytest.mark.parametrize(("email", "name"), [("dana@example.com", "Dana Lee"), ("sam@example.com", "sam@example.com")])
def test_a_made_up_teammate_can_sign_in(test_mode: TestClient, email: str, name: str) -> None:
    token = test_mode.post("/api/test/sign-in", json={"email": email}).json()["token"]

    response = test_mode.get("/api/me", headers={"Authorization": f"Bearer {token}"})

    assert response.json()["name"] == name


def test_nobody_else_can_sign_in(test_mode: TestClient) -> None:
    response = test_mode.post("/api/test/sign-in", json={"email": "eve@example.com"})

    assert response.status_code == 422


def test_the_browser_is_told_to_use_it_and_not_supabase(test_mode: TestClient) -> None:
    assert test_mode.get("/api/config").json() == {
        "supabase_url": "",
        "supabase_publishable_key": "",
        "test_sign_in": True,
    }


def test_there_is_no_such_route_when_it_is_off(client: TestClient) -> None:
    response = client.post("/api/test/sign-in", json={"email": "dana@example.com"})

    assert response.status_code == 404


def test_the_app_refuses_to_start_with_it_on_postgres(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ACCOUNTABLE_TEST_SIGN_IN", "1")

    with pytest.raises(RuntimeError, match="only works with a SQLite database"):
        create_app("postgresql://someone:secret@db.invalid/postgres")


def test_the_app_refuses_to_start_with_it_where_others_can_reach_it(
    database_url: str, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("ACCOUNTABLE_TEST_SIGN_IN", "1")
    monkeypatch.setenv("ACCOUNTABLE_HOST", "0.0.0.0")

    with pytest.raises(RuntimeError, match=r"127\.0\.0\.1"):
        create_app(database_url)
