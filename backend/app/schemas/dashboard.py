from backend.app.domain.stages import Stage
from backend.app.schemas.activities import ActivityListItem
from backend.app.schemas.common import ResponseBody


class Summary(ResponseBody):
    """Money is whole US dollars."""

    open_pipeline_value: int
    expected_revenue: int
    revenue_won_this_month: int
    overdue_follow_ups: int


class MonthWon(ResponseBody):
    month: str  # "2026-06"
    revenue_won: int
    deals_won: int


class FunnelStep(ResponseBody):
    stage: Stage
    value: int


class Dashboard(ResponseBody):
    summary: Summary
    months: list[MonthWon]  # the last 6 months, oldest first
    funnel: list[FunnelStep]
    follow_ups: list[ActivityListItem]
    recent_activity: list[ActivityListItem]
