from fastapi import APIRouter, Request

from backend.app.copilot import model
from backend.app.copilot.agent import Agent
from backend.app.copilot.tools import OwnApi
from backend.app.schemas.copilot import CopilotReply, CopilotRequest, CopilotStatus

router = APIRouter(prefix="/copilot", tags=["copilot"])


@router.get("", response_model=CopilotStatus)
def read_status() -> CopilotStatus:
    reason = model.unavailable_reason()
    return CopilotStatus(available=reason is None, reason=reason)


@router.post("/messages", response_model=CopilotReply)
async def send_message(body: CopilotRequest, request: Request):
    api = OwnApi(request.app, request.headers["Authorization"])
    # Tests put a stand-in for the network here.
    agent = Agent(api, getattr(request.app.state, "model_transport", None))
    transcript = [message.model_dump(exclude_none=True) for message in body.transcript]
    if body.message is not None:
        return await agent.ask(transcript, body.message)
    if body.decision == "confirm":
        return await agent.confirm(transcript)
    return await agent.cancel(transcript)
