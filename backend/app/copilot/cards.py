"""The card shown before a change. The app writes it from the change itself, so the model can't dress it up."""

from datetime import date, datetime

from backend.app.copilot.tools import Call, OwnApi, ToolRefused
from backend.app.domain.stages import Stage, stage_name

_LABELS = {
    "organization_id": "Organization",
    "contact_id": "Contact",
    "deal_id": "Deal",
    "job_title": "Job title",
    "close_date": "Close date",
    "occurred_at": "When",
    "follow_up_date": "Follow-up date",
}
_LINKS = {"organization_id": "organizations", "contact_id": "contacts", "deal_id": "deals"}


async def _name(api: OwnApi, kind: str, record_id: int) -> str:
    record = await api.send("GET", f"/{kind}/{record_id}")
    assert isinstance(record, dict)
    return record["name"]


def _date(text: str) -> str:
    day = date.fromisoformat(text)
    return f"{day.day} {day:%b %Y}"


async def _value(api: OwnApi, field: str, value: object) -> str:
    if value is None or value == "":
        return "Empty"
    if field in _LINKS and isinstance(value, int):
        return await _name(api, _LINKS[field], value)
    if field == "stage":
        return stage_name(Stage(value))
    if field == "value":
        return f"${int(str(value)):,} USD"
    if field == "probability":
        return f"{value}%"
    if field in ("close_date", "follow_up_date"):
        return _date(str(value))
    if field == "occurred_at":
        moment = datetime.fromisoformat(str(value))
        return f"{_date(moment.date().isoformat())} {moment:%H:%M %Z}"
    if isinstance(value, bool):
        return "Yes" if value else "No"
    return str(value)


async def _activity(api: OwnApi, call: Call) -> str:
    """The words that say which activity this is, read from the timeline it is on."""
    on = {key: value for key, value in call.keys.items() if key != "id"}
    if len(on) != 1:
        raise ToolRefused("Give the deal_id or the contact_id the activity is on.")
    rows = await api.send("GET", "/activities", params=on)
    assert isinstance(rows, list)
    for row in rows:
        if row["id"] == call.keys["id"]:
            return f'{row["type"]} "{row["description"][:80]}"'
    raise ToolRefused("That activity is not on that timeline.")


async def _title(api: OwnApi, call: Call) -> str:
    name = call.tool.name
    if name == "edit_activity":
        return f"Edit {await _activity(api, call)}"
    if name == "add_activity":
        return f"Log {(call.body or {})['type']}"
    verb, kind = name.split("_", 1)
    if verb == "add":
        return f"Add {kind}"
    return f"{verb.capitalize()} {kind}: {await _name(api, kind + 's', call.keys['id'])}"


async def card_for(api: OwnApi, call: Call) -> dict:
    """Raises ToolRefused if a record it names doesn't exist. Every value that would be sent is listed."""
    rows = [
        {"label": _LABELS.get(field, field.capitalize()), "value": await _value(api, field, value)}
        for field, value in (call.body or {}).items()
        if not (call.tool.name == "move_deal" and field == "index")
    ]
    return {"title": await _title(api, call), "rows": rows}
