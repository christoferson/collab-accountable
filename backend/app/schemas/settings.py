from typing import Any

from pydantic import Field, field_validator

from backend.app.schemas.common import RequestBody, ResponseBody, UtcDateTime, blank_to_none


class SettingsBody(RequestBody):
    """Both settings are sent together, so a save can't half apply."""

    company_name: str | None = Field(max_length=100)
    # Strict, so that "10" or true isn't quietly read as a number.
    cold_after_days: int = Field(strict=True, ge=1, le=365)

    @field_validator("company_name", mode="before")
    @classmethod
    def _tidy(cls, value: Any) -> Any:
        # Postgres can't store a null character.
        return blank_to_none(value.replace("\x00", "")) if isinstance(value, str) else value


class SettingsOut(ResponseBody):
    company_name: str | None
    cold_after_days: int
    changed_by: str | None
    changed_at: UtcDateTime | None
