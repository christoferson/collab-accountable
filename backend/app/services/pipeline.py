"""The one place a deal changes stage or position, whether by drag, by the move endpoint or by editing."""

from dataclasses import replace
from typing import Any

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.entities import Activity, ActivityType, Deal
from backend.app.domain.errors import NotFound, ValidationFailed
from backend.app.domain.pipeline import reorder
from backend.app.domain.stages import Stage, is_open, stage_name, usual_probability
from backend.app.repositories.activities import ActivityRepository
from backend.app.repositories.deals import DealRepository
from backend.app.services.deal_rules import check_deal_references


def _require(repo: DealRepository, deal_id: int) -> Deal:
    deal = repo.get(deal_id)
    if deal is None:
        raise NotFound("That deal does not exist.")
    return deal


def _place(conn: Connection, deal: Deal, stage: Stage, index: int) -> Deal:
    """Moves a deal to `index` in `stage` and renumbers the columns. Does not touch the deal's other fields."""
    repo = DealRepository(conn)
    target = repo.column(stage)
    others = [other for other in target if other != deal.id]
    if not 0 <= index <= len(others):
        raise ValidationFailed({"index": f"Choose a place from 0 to {len(others)}."})

    repo.place_column(stage, reorder(target, deal.saved_id, index))
    if stage != deal.stage:
        # No gaps are left behind in the column the deal came from.
        repo.place_column(deal.stage, [other for other in repo.column(deal.stage) if other != deal.id])
    return replace(deal, stage=stage, position=index)


def _record_stage_change(conn: Connection, deal: Deal, old: Stage, new: Stage, user_id: int) -> None:
    ActivityRepository(conn).add(
        Activity(
            type=ActivityType.STAGE_CHANGE,
            deal_id=deal.id,
            description=f"Moved from {stage_name(old)} to {stage_name(new)}",
            occurred_at=clock.now(),
            created_by_id=user_id,
            updated_by_id=user_id,
        )
    )


def move_deal(conn: Connection, deal_id: int, stage: Stage, index: int, user_id: int) -> Deal:
    """Drops a deal at `index` in `stage`. A different stage also resets the probability to the stage's usual
    value, sets the close date to today for Won and Lost, and adds a line to the deal's timeline.
    All of it succeeds or fails together, because the request has one transaction."""
    repo = DealRepository(conn)
    # Before reading, so what is read can't be changed by another move until this one is done.
    repo.lock_all()
    deal = _require(repo, deal_id)
    old_stage = deal.stage
    # Only the card that was moved counts as changed, not the ones renumbered around it.
    moved = replace(_place(conn, deal, stage, index), updated_by_id=user_id)
    if stage == old_stage:
        repo.update(moved)
        return moved

    changed = replace(
        moved,
        probability=usual_probability(stage),
        close_date=moved.close_date if is_open(stage) else clock.today(),
    )
    repo.update(changed)
    _record_stage_change(conn, changed, old_stage, stage, user_id)
    return changed


def update_deal(conn: Connection, deal_id: int, changes: dict[str, Any], user_id: int) -> Deal:
    """Edits a deal. A different stage goes through the same code as a move and lands at the top of its column,
    so the stage's usual probability replaces any probability sent with it."""
    repo = DealRepository(conn)
    changes = dict(changes)
    stage = changes.pop("stage", None)
    # Even without a new stage: saving writes every field, so a move made after the read would be undone. It also
    # keeps the order that move_deal locks in.
    repo.lock_all()
    deal = replace(_require(repo, deal_id), **changes, updated_by_id=user_id)
    check_deal_references(conn, deal)
    repo.update(deal)
    if stage is not None and stage != deal.stage:
        return move_deal(conn, deal_id, stage, 0, user_id)
    return deal
