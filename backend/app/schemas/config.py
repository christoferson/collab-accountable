from backend.app.schemas.common import ResponseBody


class BrowserConfig(ResponseBody):
    supabase_url: str
    supabase_publishable_key: str
    test_sign_in: bool
