from typing import Literal

from pydantic import BaseModel, Field, model_validator

from backend.app.schemas.common import RequestBody, ResponseBody


class FunctionCall(BaseModel):
    name: str = Field(max_length=100)
    arguments: str = Field(max_length=20_000)


class ToolCall(BaseModel):
    id: str = Field(max_length=200)
    type: Literal["function"] = "function"
    function: FunctionCall


class CopilotMessage(BaseModel):
    """One entry of the transcript. There is no system entry: the backend writes the instructions itself."""

    role: Literal["user", "assistant", "tool"]
    content: str | None = Field(default=None, max_length=50_000)
    tool_calls: list[ToolCall] | None = None
    tool_call_id: str | None = Field(default=None, max_length=200)


class CopilotRequest(RequestBody):
    """Either a new message, or the answer to the card the transcript ends with."""

    transcript: list[CopilotMessage] = Field(default_factory=list, max_length=200)
    message: str | None = Field(default=None, min_length=1, max_length=2000)
    decision: Literal["confirm", "cancel"] | None = None

    @model_validator(mode="after")
    def _one_of_the_two(self) -> "CopilotRequest":
        if (self.message is None) == (self.decision is None):
            raise ValueError("Send a message or a decision.")
        return self


class CardRow(ResponseBody):
    label: str
    value: str


class Card(ResponseBody):
    title: str
    rows: list[CardRow]


class CopilotReply(ResponseBody):
    transcript: list[CopilotMessage]
    answer: str | None
    card: Card | None
    looked_up: list[str]
    # A confirmed change was made in this request.
    saved: bool


class CopilotStatus(ResponseBody):
    available: bool
    reason: str | None
