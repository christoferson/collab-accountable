import io
import json
import time
import urllib.request
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from jwt.algorithms import ECAlgorithm

from backend.app.auth.tokens import InvalidToken, TokenVerifier, supabase_verifier
from backend.app.db.engine import make_engine
from backend.app.main import create_app
from backend.app.repositories.users import UserRepository
from backend.tests.signin import ISSUER, KEY, as_person, make_token

OPEN_PATHS = {"/api/health", "/api/config"}
OTHER_KEY = ec.generate_private_key(ec.SECP256R1())

BAD_TOKENS = {
    "a bad signature": lambda: make_token(key=OTHER_KEY),
    "an expired token": lambda: make_token(exp=datetime.now(UTC) - timedelta(minutes=5)),
    "the wrong issuer": lambda: make_token(iss="https://someone-else.invalid/auth/v1"),
    "the wrong audience": lambda: make_token(aud="anon"),
    "an anonymous token": lambda: make_token(is_anonymous=True),
    "a token without an email": lambda: make_token(email=None),
    "text that is not a token": lambda: "not-a-token",
}


def _protected_routes(client: TestClient) -> list[tuple[str, str]]:
    paths = client.app.openapi()["paths"]  # ty: ignore[missing-attribute]
    return [
        (method.upper(), path.replace("{", "").replace("}", ""))
        for path, methods in paths.items()
        if path not in OPEN_PATHS
        for method in methods
    ]


def _assert_every_route_refuses(client: TestClient, headers: dict[str, str]) -> None:
    routes = _protected_routes(client)
    assert len(routes) > 20
    for method, path in routes:
        path = path.replace("organization_id", "1").replace("contact_id", "1")
        path = path.replace("deal_id", "1").replace("activity_id", "1")
        response = client.request(method, path, headers=headers)
        assert (response.status_code, response.json()) == (401, {"message": "Sign in to continue."}), (method, path)


@pytest.fixture
def signed_out(client: TestClient) -> TestClient:
    del client.headers["Authorization"]
    return client


def test_every_route_refuses_a_request_with_no_token(signed_out: TestClient) -> None:
    _assert_every_route_refuses(signed_out, {})


@pytest.mark.parametrize("token", BAD_TOKENS.values(), ids=BAD_TOKENS)
def test_every_route_refuses(signed_out: TestClient, token) -> None:
    _assert_every_route_refuses(signed_out, {"Authorization": f"Bearer {token()}"})


def test_health_answers_without_a_token(signed_out: TestClient) -> None:
    assert signed_out.get("/api/health").status_code == 200


def test_config_answers_without_a_token_and_holds_only_what_the_browser_needs(
    signed_out: TestClient, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("SUPABASE_URL", "https://project.supabase.invalid/")
    monkeypatch.setenv("SUPABASE_PUBLISHABLE_KEY", "sb_publishable_abc")
    monkeypatch.setenv("DATABASE_URL", "postgresql://someone:secret@db.invalid/postgres")

    response = signed_out.get("/api/config")

    assert response.json() == {
        "supabase_url": "https://project.supabase.invalid",
        "supabase_publishable_key": "sb_publishable_abc",
        "test_sign_in": False,
    }


@pytest.mark.parametrize(
    ("email", "name", "shown", "initials"),
    [
        ("dana@example.com", "Dana Lee", "Dana Lee", "DL"),
        ("mo@example.com", "Mo van der Berg", "Mo van der Berg", "MB"),
        ("cher@example.com", "cher", "cher", "C"),
        ("sam@example.com", None, "sam@example.com", "S"),
        ("sam@example.com", "  ", "sam@example.com", "S"),
    ],
)
def test_a_person_is_shown_by_name_or_else_email(
    client: TestClient, email: str, name: str | None, shown: str, initials: str
) -> None:
    response = client.get("/api/me", headers=as_person(email, name))

    assert response.json() == {"name": shown, "email": email, "initials": initials}


def test_a_person_can_not_rename_themselves(client: TestClient) -> None:
    client.get("/api/me", headers=as_person("dana@example.com", "Dana Lee"))

    response = client.get("/api/me", headers=as_person("dana@example.com", "Sam Boss"))

    assert response.json()["name"] == "Dana Lee"


def test_a_person_with_no_name_can_not_give_themselves_one(client: TestClient) -> None:
    client.get("/api/me", headers=as_person("sam@example.com", None))

    response = client.get("/api/me", headers=as_person("sam@example.com", "Dana Lee"))

    assert response.json()["name"] == "sam@example.com"


def test_a_changed_email_is_taken_from_the_next_token(client: TestClient) -> None:
    client.get("/api/me", headers=as_person("dana@example.com", "Dana Lee"))

    response = client.get(
        "/api/me",
        headers={"Authorization": f"Bearer {make_token('new@example.com', 'Sam Boss', sub='id-of-dana@example.com')}"},
    )

    assert response.json() == {"name": "Dana Lee", "email": "new@example.com", "initials": "DL"}


def test_saving_the_same_person_twice_keeps_one_row(client: TestClient, database_url: str) -> None:
    from backend.app.domain.entities import User

    engine = make_engine(database_url)
    with engine.begin() as conn:
        repo = UserRepository(conn)
        first = repo.save(User(auth_id="a", email="a@example.com"))
        second = repo.save(User(auth_id="a", email="ann@example.com", name="Ann"))
        rows = repo.list()
    engine.dispose()

    assert first.id == second.id
    assert [(row.email, row.name) for row in rows] == [("ann@example.com", None)]


def test_an_unreachable_sign_in_service_does_not_sign_anyone_out(database_url: str) -> None:
    def unreachable(_token: str) -> str:
        raise jwt.PyJWKClientConnectionError("no network")

    app = create_app(database_url, verifier=TokenVerifier(unreachable, ISSUER))
    with TestClient(app, base_url="http://127.0.0.1") as client:
        response = client.get("/api/me", headers=as_person("a@example.com", None))

    assert (response.status_code, response.json()) == (
        503,
        {"message": "Could not reach the sign-in service. Try again."},
    )


def test_with_no_supabase_project_set_nobody_can_get_in(database_url: str) -> None:
    with TestClient(create_app(database_url), base_url="http://127.0.0.1") as client:
        response = client.get("/api/organizations", headers=as_person("a@example.com", None))

    assert response.status_code == 401


def test_a_name_too_long_to_store_is_shortened(client: TestClient) -> None:
    response = client.get("/api/me", headers=as_person("long@example.com", "x" * 300))

    assert response.json()["name"] == "x" * 200


def test_a_key_removed_from_supabase_is_soon_refused(monkeypatch: pytest.MonkeyPatch) -> None:
    public = ECAlgorithm.to_jwk(KEY.public_key(), as_dict=True)
    published = [{**public, "kid": "old", "use": "sig", "alg": "ES256"}]
    now = [1000.0]
    monkeypatch.setattr(time, "monotonic", lambda: now[0])

    def download(*_args: object, **_kwargs: object) -> io.BytesIO:
        return io.BytesIO(json.dumps({"keys": published}).encode())

    monkeypatch.setattr(urllib.request.OpenerDirector, "open", download)
    verifier = supabase_verifier("https://project.supabase.invalid")
    token = make_token(headers={"kid": "old"})
    assert verifier.verify(token).email == "pat@example.com"

    published[0] = {**published[0], "kid": "new"}
    now[0] += 3600

    with pytest.raises(InvalidToken):
        verifier.verify(token)
