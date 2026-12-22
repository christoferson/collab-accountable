from datetime import UTC, datetime
from typing import Annotated, Any, ClassVar

from pydantic import BaseModel, ConfigDict, PlainSerializer, ValidationInfo, field_validator


def _as_utc_z(moment: datetime) -> str:
    return moment.astimezone(UTC).isoformat().replace("+00:00", "Z")


# Times go to the browser as ISO 8601 in UTC with a Z.
UtcDateTime = Annotated[datetime, PlainSerializer(_as_utc_z, return_type=str, when_used="json")]


class RequestBody(BaseModel):
    """Base for request bodies: no unknown fields, and text is trimmed."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class ResponseBody(BaseModel):
    model_config = ConfigDict(from_attributes=True)


def blank_to_none(value: Any) -> Any:
    """An empty optional text box arrives as "", which means no value."""
    if isinstance(value, str) and not value.strip():
        return None
    return value


class PatchBody(RequestBody):
    """A partial edit. Only the fields that were sent change, and required fields can't be set to null."""

    required_fields: ClassVar[tuple[str, ...]] = ()

    @field_validator("*")
    @classmethod
    def _required_fields_stay_set(cls, value: Any, info: ValidationInfo) -> Any:
        if value is None and info.field_name in cls.required_fields:
            raise ValueError("This is required.")
        return value
