"""Added to the app only when the test sign-in is on."""

from fastapi import APIRouter, Request

from backend.app.auth.test_sign_in import TEAMMATES
from backend.app.domain.errors import ValidationFailed
from backend.app.schemas.test_sign_in import TestSignInBody, TestToken

router = APIRouter(prefix="/test", tags=["test"])


@router.post("/sign-in", response_model=TestToken)
def sign_in(body: TestSignInBody, request: Request) -> TestToken:
    email = body.email.lower()
    if email not in TEAMMATES:
        raise ValidationFailed({"email": f"Choose {' or '.join(TEAMMATES)}."})
    return TestToken(token=request.app.state.test_sign_in.token_for(email))
