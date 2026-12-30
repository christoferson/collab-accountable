from backend.app.schemas.common import ResponseBody


class Me(ResponseBody):
    name: str
    email: str
    initials: str
