"""Checks a sign-in token: who signed it, that it is still valid, and who it is for."""

from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

import jwt

ALGORITHM = "ES256"
AUDIENCE = "authenticated"
# The difference allowed between this computer's clock and the one that signed the token.
CLOCK_LEEWAY_SECONDS = 10
# What the users table holds. People can change their own name in Supabase.
NAME_MAX_LENGTH = 200


class InvalidToken(Exception):
    """There is no token, or it can't be trusted."""


class SignInUnavailable(Exception):
    """The keys that tokens are checked with could not be fetched."""


@dataclass(frozen=True)
class Identity:
    """Who a checked token says is asking."""

    auth_id: str
    email: str
    name: str | None


def _display_name(metadata: object) -> str | None:
    if not isinstance(metadata, dict):
        return None
    for key in ("display_name", "full_name", "name"):
        value = metadata.get(key)
        if isinstance(value, str) and value.strip():
            return value.strip()[:NAME_MAX_LENGTH]
    return None


class TokenVerifier:
    def __init__(self, key_for: Callable[[str], Any], issuer: str) -> None:
        self._key_for = key_for
        self._issuer = issuer

    def verify(self, token: str) -> Identity:
        try:
            claims = jwt.decode(
                token,
                self._key_for(token),
                algorithms=[ALGORITHM],
                audience=AUDIENCE,
                issuer=self._issuer,
                leeway=CLOCK_LEEWAY_SECONDS,
                options={"require": ["exp", "iss", "aud", "sub"]},
            )
        except jwt.PyJWKClientConnectionError as error:
            raise SignInUnavailable from error
        except jwt.PyJWTError as error:
            raise InvalidToken from error
        email = claims.get("email")
        if claims.get("is_anonymous") or not email:
            raise InvalidToken
        return Identity(auth_id=claims["sub"], email=email, name=_display_name(claims.get("user_metadata")))


def supabase_verifier(supabase_url: str) -> TokenVerifier:
    """Checks tokens with the Supabase project's public keys, so no secret is needed."""
    issuer = f"{supabase_url}/auth/v1"
    # The set of keys is kept for 5 minutes, so a key removed in Supabase is soon refused. Keeping single keys
    # as well (`cache_keys`) would never let one go.
    keys = jwt.PyJWKClient(f"{issuer}/.well-known/jwks.json")
    return TokenVerifier(lambda token: keys.get_signing_key_from_jwt(token).key, issuer)


def _no_key(_token: str) -> Any:
    raise InvalidToken


def refusing_verifier() -> TokenVerifier:
    """For an app with no Supabase project set: nobody can be signed in."""
    return TokenVerifier(_no_key, issuer="")
