from backend.app.schemas.common import RequestBody, ResponseBody


class TestSignInBody(RequestBody):
    email: str


class TestToken(ResponseBody):
    token: str
