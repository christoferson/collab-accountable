"""Tokens signed with the tests' own key pair, standing in for Supabase, so no test needs the network."""

from datetime import UTC, datetime, timedelta
from pathlib import Path

import jwt
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient

from backend.app.auth.tokens import TokenVerifier
from backend.app.main import create_app

ISSUER = "https://project.supabase.invalid/auth/v1"
KEY = ec.generate_private_key(ec.SECP256R1())
_PUBLIC_KEY = KEY.public_key()
VERIFIER = TokenVerifier(lambda _token: _PUBLIC_KEY, ISSUER)


def make_token(
    email: str | None = "pat@example.com",
    name: str | None = "Pat Doe",
    key: ec.EllipticCurvePrivateKey = KEY,
    headers: dict[str, str] | None = None,
    **claims: object,
) -> str:
    body = {
        "sub": f"id-of-{email}",
        "email": email,
        "user_metadata": {"display_name": name},
        "iss": ISSUER,
        "aud": "authenticated",
        "exp": datetime.now(UTC) + timedelta(hours=1),
        **claims,
    }
    return jwt.encode(body, key, algorithm="ES256", headers=headers)


def as_person(email: str, name: str | None) -> dict[str, str]:
    """Headers that make one request come from this person."""
    return {"Authorization": f"Bearer {make_token(email, name)}"}


def app_client(database_url: str, app_dir: Path | None = None) -> TestClient:
    """The app on this database, signed in as Pat Doe."""
    app = create_app(database_url, verifier=VERIFIER, app_dir=app_dir)
    return TestClient(app, base_url="http://127.0.0.1", headers=as_person("pat@example.com", "Pat Doe"))
