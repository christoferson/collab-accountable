from backend.app.domain.stages import Stage
from backend.app.schemas.common import ResponseBody


class Counts(ResponseBody):
    add: int
    skip: int


class StageFound(ResponseBody):
    # What a choice for this stage is sent back under.
    key: str
    name: str
    deals: int
    # None when there is no starting guess, and the person has to choose.
    stage: Stage | None


class RowNote(ResponseBody):
    type: str
    source: str
    row: int
    name: str
    reason: str


class ImportPreview(ResponseBody):
    organizations: Counts
    contacts: Counts
    deals: Counts
    stages: list[StageFound]
    left_out: list[RowNote]
    without_contact: list[RowNote]


class Totals(ResponseBody):
    organizations: int
    contacts: int
    deals: int


class ImportResult(ResponseBody):
    added: Totals
    skipped: Totals
    left_out: int
