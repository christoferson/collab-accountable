from datetime import date

from sqlalchemy import func, select
from sqlalchemy.engine import Connection

from backend.app.db.tables import deals
from backend.app.domain.stages import Stage, is_open


class DashboardQueries:
    """The database reads behind the dashboard. The service turns them into figures."""

    def __init__(self, conn: Connection) -> None:
        self.conn = conn

    def open_deals(self) -> list[tuple[int, int]]:
        """(value, probability) of every deal in an open stage."""
        open_stages = [stage.value for stage in Stage if is_open(stage)]
        rows = self.conn.execute(select(deals.c.value, deals.c.probability).where(deals.c.stage.in_(open_stages)))
        return [(row.value, row.probability) for row in rows]

    def won_between(self, first_day: date, day_after_last: date) -> list[tuple[date, int]]:
        """(close date, value) of Won deals closing in the range."""
        rows = self.conn.execute(
            select(deals.c.close_date, deals.c.value).where(
                deals.c.stage == Stage.WON.value,
                deals.c.close_date >= first_day,
                deals.c.close_date < day_after_last,
            )
        )
        return [(row.close_date, row.value) for row in rows]

    def value_by_stage(self) -> dict[Stage, int]:
        rows = self.conn.execute(select(deals.c.stage, func.sum(deals.c.value)).group_by(deals.c.stage))
        return {Stage(stage): total for stage, total in rows}
