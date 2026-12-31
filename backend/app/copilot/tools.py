"""What the Copilot can do. Each tool is a call to the app's own API, made with the person's token."""

import json
from dataclasses import dataclass

import httpx2
from pydantic import BaseModel, ValidationError
from starlette.types import ASGIApp

from backend.app.auth.tokens import InvalidToken
from backend.app.schemas.activities import ActivityCreate, ActivityUpdate
from backend.app.schemas.contacts import ContactCreate, ContactUpdate
from backend.app.schemas.deals import DealCreate, DealMove, DealUpdate
from backend.app.schemas.organizations import OrganizationCreate, OrganizationUpdate

# Kept from the model: the names of who added and changed records, which can be email addresses.
_PRIVATE = ("added_by", "changed_by")
_MAX_RESULT = 40_000


class ToolRefused(Exception):
    """The arguments can't be used, or the app said no. The message goes to the model or the person."""


@dataclass(frozen=True)
class Tool:
    name: str
    description: str
    method: str
    path: str
    # For a lookup, what the person is told was looked up. A tool without one changes something.
    looked_up: str | None = None
    body: type[BaseModel] | None = None
    # Arguments that pick which records, not sent in the body.
    keys: tuple[str, ...] = ()

    @property
    def changes(self) -> bool:
        return self.looked_up is None


def _read(name: str, description: str, path: str, looked_up: str, keys: tuple[str, ...] = ()) -> Tool:
    return Tool(name, description, "GET", path, looked_up=looked_up, keys=keys)


TOOLS = {
    tool.name: tool
    for tool in (
        _read("get_dashboard", "Dashboard figures, follow-ups and recent activity.", "/dashboard", "the dashboard"),
        _read("get_forecast", "Expected revenue of open deals by close month.", "/insights/forecast", "the forecast"),
        _read("get_going_cold", "Open deals with no recent activity.", "/insights/going-cold", "deals going cold"),
        _read("list_organizations", "All organizations.", "/organizations", "organizations"),
        _read("list_contacts", "All contacts.", "/contacts", "contacts"),
        _read("list_deals", "All deals with stage, value and close date.", "/deals", "deals"),
        _read("get_organization", "One organization.", "/organizations/{id}", "an organization", ("id",)),
        _read("get_contact", "One contact.", "/contacts/{id}", "a contact", ("id",)),
        _read("get_deal", "One deal.", "/deals/{id}", "a deal", ("id",)),
        _read(
            "get_timeline",
            "Activities of one deal or one contact. Give deal_id or contact_id.",
            "/activities",
            "a timeline",
            ("deal_id", "contact_id"),
        ),
        Tool("add_organization", "Add an organization.", "POST", "/organizations", body=OrganizationCreate),
        Tool(
            "edit_organization",
            "Change fields of an organization. Send only the fields that change.",
            "PATCH",
            "/organizations/{id}",
            body=OrganizationUpdate,
            keys=("id",),
        ),
        Tool("add_contact", "Add a contact.", "POST", "/contacts", body=ContactCreate),
        Tool(
            "edit_contact",
            "Change fields of a contact. Send only the fields that change.",
            "PATCH",
            "/contacts/{id}",
            body=ContactUpdate,
            keys=("id",),
        ),
        Tool("add_deal", "Add a deal.", "POST", "/deals", body=DealCreate),
        Tool(
            "edit_deal",
            "Change fields of a deal. Send only the fields that change.",
            "PATCH",
            "/deals/{id}",
            body=DealUpdate,
            keys=("id",),
        ),
        Tool("move_deal", "Move a deal to another stage.", "POST", "/deals/{id}/move", body=DealMove, keys=("id",)),
        Tool(
            "add_activity",
            "Log a note, call or email on one deal or one contact, with an optional follow-up date.",
            "POST",
            "/activities",
            body=ActivityCreate,
        ),
        Tool(
            "edit_activity",
            "Change an activity or mark its follow-up done. Give its id, and the deal_id or contact_id it is on.",
            "PATCH",
            "/activities/{id}",
            body=ActivityUpdate,
            keys=("id", "deal_id", "contact_id"),
        ),
    )
}


def _plain(schema: object, definitions: dict) -> object:
    """A JSON schema with references written out and titles left out, which small models read more reliably."""
    if isinstance(schema, list):
        return [_plain(item, definitions) for item in schema]
    if not isinstance(schema, dict):
        return schema
    if "$ref" in schema:
        return _plain(definitions[schema["$ref"].rsplit("/", 1)[-1]], definitions)
    return {
        key: {name: _plain(value, definitions) for name, value in item.items()}
        if key == "properties"
        else _plain(item, definitions)
        for key, item in schema.items()
        if key not in ("title", "default", "$defs", "additionalProperties")
    }


def _parameters(tool: Tool) -> dict:
    schema = tool.body.model_json_schema() if tool.body else {"type": "object", "properties": {}}
    plain = _plain(schema, schema.get("$defs", {}))
    assert isinstance(plain, dict)
    properties = {key: {"type": "integer"} for key in tool.keys}
    properties |= {name: value for name, value in plain["properties"].items() if not _is_position(tool, name)}
    required = [name for name in plain.get("required", []) if not _is_position(tool, name)]
    if "id" in tool.keys:
        required = ["id", *required]
    return {"type": "object", "properties": properties, "required": required}


def _is_position(tool: Tool, name: str) -> bool:
    # A moved card goes to the top of its column, so the model isn't asked where.
    return tool.name == "move_deal" and name == "index"


def descriptions() -> list[dict]:
    """The tools as OpenRouter wants them."""
    return [
        {
            "type": "function",
            "function": {"name": tool.name, "description": tool.description, "parameters": _parameters(tool)},
        }
        for tool in TOOLS.values()
    ]


@dataclass(frozen=True)
class Call:
    """A tool with arguments that have been checked."""

    tool: Tool
    keys: dict[str, int]
    body: dict | None


def _record_id(value: object) -> int:
    # Only a whole number can go into a path, so an argument can't reach another route.
    if isinstance(value, str) and value.isdecimal():
        value = int(value)
    if not isinstance(value, int) or isinstance(value, bool) or value < 0:
        raise ToolRefused("An id must be a whole number.")
    return value


def read_call(name: str, arguments: str) -> Call:
    tool = TOOLS.get(name)
    if tool is None:
        raise ToolRefused("There is no such tool.")
    try:
        given = json.loads(arguments or "{}")
    except ValueError as error:
        raise ToolRefused("The arguments are not JSON.") from error
    if not isinstance(given, dict):
        raise ToolRefused("The arguments must be an object.")
    keys = {key: _record_id(given.pop(key)) for key in tool.keys if given.get(key) is not None}
    for key in tool.keys:
        given.pop(key, None)
    if "id" in tool.keys and "id" not in keys:
        raise ToolRefused("Give the id.")
    if tool.body is None:
        return Call(tool, keys, None)
    if tool.name == "move_deal":
        given["index"] = 0
    try:
        checked = tool.body.model_validate(given)
    except ValidationError as error:
        problems = "; ".join(f"{'.'.join(map(str, item['loc']))}: {item['msg']}" for item in error.errors())
        raise ToolRefused(problems) from error
    # The usual form of each value, so the card and the save read the same whatever way the model wrote it.
    return Call(tool, keys, checked.model_dump(mode="json", exclude_unset=True))


def _without_private(data: object) -> object:
    if isinstance(data, list):
        return [_without_private(item) for item in data]
    if isinstance(data, dict):
        return {key: _without_private(value) for key, value in data.items() if key not in _PRIVATE}
    return data


def for_model(data: object) -> str:
    """A result as the model gets it."""
    text = json.dumps(_without_private(data), separators=(",", ":"))
    return text if len(text) <= _MAX_RESULT else text[:_MAX_RESULT] + " (cut off: too long)"


class OwnApi:
    """The app's own API, called inside the backend as the signed-in person."""

    def __init__(self, app: ASGIApp, authorization: str) -> None:
        self._app = app
        self._authorization = authorization

    async def send(self, method: str, path: str, params: dict | None = None, body: dict | None = None) -> object:
        transport = httpx2.ASGITransport(app=self._app)
        headers = {"Authorization": self._authorization}
        async with httpx2.AsyncClient(transport=transport, base_url="http://127.0.0.1", headers=headers) as client:
            response = await client.request(method, f"/api{path}", params=params, json=body)
        if response.status_code == 401:
            raise InvalidToken
        data = response.json()
        if response.is_success:
            return data
        errors = data.get("errors")
        if errors:
            raise ToolRefused(" ".join(f"{field}: {message}" for field, message in errors.items()))
        raise ToolRefused(data.get("message", "The app refused it."))

    async def run(self, call: Call) -> object:
        path = call.tool.path.format(**call.keys)
        # Keys that aren't part of the path filter a list. For a change they only helped to find the record.
        params = None if call.tool.changes else {k: v for k, v in call.keys.items() if f"{{{k}}}" not in path}
        return await self.send(call.tool.method, path, params=params, body=call.body)
