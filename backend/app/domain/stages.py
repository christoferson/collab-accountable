"""The pipeline stages. The list lives in shared/stages.json so the frontend reads the same one."""

import json
from enum import StrEnum

from backend.app.config import REPO_ROOT

_STAGES = json.loads((REPO_ROOT / "shared" / "stages.json").read_text(encoding="utf-8"))["stages"]

Stage = StrEnum("Stage", {stage["key"].upper(): stage["key"] for stage in _STAGES})

_BY_KEY = {stage["key"]: stage for stage in _STAGES}


def usual_probability(stage: Stage) -> int:
    return _BY_KEY[stage.value]["usualProbability"]


def is_open(stage: Stage) -> bool:
    """Open stages are New to Negotiation. Won and Lost are closed."""
    return _BY_KEY[stage.value]["open"]


def stage_order(stage: Stage) -> int:
    return _BY_KEY[stage.value]["order"]


def stage_name(stage: Stage) -> str:
    return _BY_KEY[stage.value]["name"]
