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


def field_message(error: Any) -> str:
    """Plain words for the most common problems with a field, from one of Pydantic's errors."""
    kind = error["type"]
    if kind in ("missing", "string_too_short"):
        return "This is required."
    if kind == "string_too_long":
        return f"Use {error['ctx']['max_length']} characters or fewer."
    if kind == "greater_than_equal":
        return f"Enter {error['ctx']['ge']} or more."
    if kind == "less_than_equal":
        return f"Enter {error['ctx']['le']} or less."
    if kind.startswith("int_"):
        return "Enter a whole number."
    if kind.startswith(("date", "datetime")):
        return "Enter a valid date."
    if kind == "enum":
        return "Choose one of the listed options."
    return error["msg"].removeprefix("Value error, ")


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
