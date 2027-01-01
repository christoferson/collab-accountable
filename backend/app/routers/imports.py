import json
from typing import Annotated

from fastapi import APIRouter, File, Form, UploadFile

from backend.app.auth.current_user import CurrentUser
from backend.app.db.engine import DbConnection
from backend.app.domain.errors import ValidationFailed
from backend.app.domain.stages import Stage
from backend.app.importer import files as reader
from backend.app.importer import save
from backend.app.importer.plan import KINDS
from backend.app.schemas.imports import Counts, ImportPreview, ImportResult, RowNote, StageFound, Totals

router = APIRouter(prefix="/import", tags=["import"])

Uploads = Annotated[list[UploadFile], File()]
# A JSON object from a stage's name in the file, in lower case, to the stage it becomes.
Choices = Annotated[str, Form()]


def _choices(stages: str) -> dict[str, Stage]:
    try:
        chosen = json.loads(stages)
        return {str(name): Stage(stage) for name, stage in chosen.items()}
    except (ValueError, AttributeError, RecursionError) as error:
        raise ValidationFailed({"stages": "Choose from the listed stages."}) from error


def _tables(uploads: list[UploadFile]) -> dict[str, reader.Table]:
    # One byte past the limit is enough to know a file is too big.
    return reader.read_files(
        [(upload.filename or "A file", upload.file.read(reader.MAX_FILE_BYTES + 1)) for upload in uploads]
    )


@router.post("/preview", response_model=ImportPreview)
def preview_import(conn: DbConnection, files: Uploads, stages: Choices = "{}") -> ImportPreview:
    choices = _choices(stages)
    plan = save.plan_import(conn, _tables(files))
    added = {kind: len(getattr(plan, kind)) for kind in KINDS}
    return ImportPreview(
        **{kind: Counts(add=added[kind], skip=plan.skipped[kind]) for kind in KINDS},
        stages=[
            StageFound(key=name, name=written, deals=count, stage=save.stage_for(name, choices))
            for name, (written, count) in plan.stages.items()
        ],
        left_out=[RowNote.model_validate(note) for note in plan.left_out],
        without_contact=[RowNote.model_validate(note) for note in plan.without_contact],
    )


@router.post("", response_model=ImportResult)
def import_files(conn: DbConnection, user: CurrentUser, files: Uploads, stages: Choices = "{}") -> ImportResult:
    plan = save.run_import(conn, _tables(files), _choices(stages), user.saved_id)
    return ImportResult(
        added=Totals(**{kind: len(getattr(plan, kind)) for kind in KINDS}),
        skipped=Totals(**plan.skipped),
        left_out=len(plan.left_out),
    )
