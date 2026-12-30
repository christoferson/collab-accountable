"""Sign-in for development and tests: made-up teammates, with tokens signed here instead of by Supabase."""

from datetime import UTC, datetime, timedelta

import jwt
from cryptography.hazmat.primitives.asymmetric import ec

from backend.app.auth.tokens import ALGORITHM, AUDIENCE, TokenVerifier

ISSUER = "accountable-test-sign-in"
# Email to display name. One has no name, so the app shows their email address.
TEAMMATES: dict[str, str | None] = {"dana@example.com": "Dana Lee", "sam@example.com": None}
_LIFETIME = timedelta(hours=12)


class TestSignIn:
    def __init__(self) -> None:
        # A new key each time the app starts, so no key for these tokens is ever stored.
        self._key = ec.generate_private_key(ec.SECP256R1())
        public_key = self._key.public_key()
        self.verifier = TokenVerifier(lambda _token: public_key, ISSUER)

    def token_for(self, email: str) -> str:
        claims = {
            "sub": f"test-{email}",
            "email": email,
            "user_metadata": {"display_name": TEAMMATES[email]},
            "iss": ISSUER,
            "aud": AUDIENCE,
            # The real time, not the app's clock, which tests hold still.
            "exp": datetime.now(UTC) + _LIFETIME,
        }
        return jwt.encode(claims, self._key, algorithm=ALGORITHM)
