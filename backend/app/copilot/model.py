"""One request to the model at OpenRouter, with every failure turned into words for the person."""

import asyncio

import httpx2

from backend.app import config

TIMEOUT_SECONDS = 60

NO_KEY = "The Copilot isn't set up yet: its OpenRouter key is missing. Ask whoever runs Accountable to add it."
NOT_FREE = "The model set in OPENROUTER_MODEL isn't a free one. Use openrouter/free or a name ending in :free."
LIMIT = "The free limit is reached. Try again later."
REFUSED = "OpenRouter refused the key. Check OPENROUTER_API_KEY."
NO_MODEL = "OpenRouter has no free model for this. Check the model name and your privacy settings at OpenRouter."
TOO_SLOW = "No answer came within 60 seconds. Try again."
FAILED = "The model didn't answer. Try again."


class ModelFailed(Exception):
    """`status` is what the browser gets. Never 401, which would sign the person out."""

    def __init__(self, status: int, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.message = message


_FAILURES = {
    401: (503, REFUSED),
    402: (429, LIMIT),
    403: (503, REFUSED),
    404: (502, NO_MODEL),
    408: (504, TOO_SLOW),
    429: (429, LIMIT),
}


def unavailable_reason() -> str | None:
    if not config.openrouter_key():
        return NO_KEY
    if not config.model_is_free(config.openrouter_model()):
        return NOT_FREE
    return None


def _failure(code: object) -> ModelFailed:
    status, message = _FAILURES.get(code, (502, FAILED)) if isinstance(code, int) else (502, FAILED)
    return ModelFailed(status, message)


async def ask(messages: list[dict], tools: list[dict], transport: httpx2.AsyncBaseTransport | None) -> dict:
    """The model's reply: `content`, or `tool_calls`, or both. `transport` stands in for the network in tests."""
    reason = unavailable_reason()
    if reason:
        raise ModelFailed(503, reason)
    body = {"model": config.openrouter_model(), "messages": messages, "tools": tools}
    headers = {"Authorization": f"Bearer {config.openrouter_key()}"}
    try:
        async with asyncio.timeout(TIMEOUT_SECONDS):
            async with httpx2.AsyncClient(transport=transport, timeout=TIMEOUT_SECONDS) as client:
                url = f"{config.openrouter_url()}/chat/completions"
                response = await client.post(url, json=body, headers=headers)
    except (TimeoutError, httpx2.TimeoutException) as error:
        raise ModelFailed(504, TOO_SLOW) from error
    except httpx2.HTTPError as error:
        raise ModelFailed(502, FAILED) from error
    if response.status_code != 200:
        raise _failure(response.status_code)
    return _reply_in(response)


def _reply_in(response: httpx2.Response) -> dict:
    try:
        data = response.json()
        # OpenRouter can answer 200 and put the model's failure in the body.
        if "error" in data:
            raise _failure(data["error"].get("code"))
        message = data["choices"][0]["message"]
        if not message.get("content") and not message.get("tool_calls"):
            raise ModelFailed(502, FAILED)
        return message
    except (ValueError, KeyError, IndexError, TypeError, AttributeError) as error:
        raise ModelFailed(502, FAILED) from error
