from datetime import date, timedelta

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.entities import Activity
from backend.app.domain.pipeline import expected_revenue
from backend.app.domain.stages import Stage, stage_order
from backend.app.repositories.activities import ActivityRepository
from backend.app.repositories.dashboard import DashboardQueries
from backend.app.services.activity_names import names_for

MONTHS_SHOWN = 6
FOLLOW_UP_DAYS = 14
RECENT_COUNT = 10


def _first_of_month(day: date, months_back: int = 0) -> date:
    index = day.year * 12 + (day.month - 1) - months_back
    return date(index // 12, index % 12 + 1, 1)


def _last_six_months(today: date) -> list[date]:
    """The first day of each of the last 6 calendar months including this one, oldest first."""
    return [_first_of_month(today, back) for back in range(MONTHS_SHOWN - 1, -1, -1)]


def _funnel(value_by_stage: dict[Stage, int]) -> list[tuple[Stage, int]]:
    """For New to Won, the value of deals at that stage or a later one. Lost deals are left out."""
    stages = sorted((stage for stage in Stage if stage != Stage.LOST), key=stage_order)
    return [
        (stage, sum(value_by_stage.get(later, 0) for later in stages if stage_order(later) >= stage_order(stage)))
        for stage in stages
    ]


def build_dashboard(conn: Connection) -> dict:
    today = clock.today()
    queries = DashboardQueries(conn)
    activities = ActivityRepository(conn)

    open_deals = queries.open_deals()
    months = _last_six_months(today)
    won = queries.won_between(months[0], _first_of_month(today, -1))

    by_month = [
        {
            "month": month.strftime("%Y-%m"),
            "revenue_won": sum(value for closed, value in won if _first_of_month(closed) == month),
            "deals_won": sum(1 for closed, _ in won if _first_of_month(closed) == month),
        }
        for month in months
    ]

    follow_ups = activities.open_follow_ups(today + timedelta(days=FOLLOW_UP_DAYS))
    recent = activities.recent(RECENT_COUNT)

    return {
        "summary": {
            "open_pipeline_value": sum(value for value, _ in open_deals),
            "expected_revenue": expected_revenue(open_deals),
            "revenue_won_this_month": by_month[-1]["revenue_won"],
            "overdue_follow_ups": activities.overdue_count(today),
        },
        "months": by_month,
        "funnel": [{"stage": stage, "value": value} for stage, value in _funnel(queries.value_by_stage())],
        "follow_ups": _with_names(conn, follow_ups, today),
        "recent_activity": _with_names(conn, recent, today),
    }


def _with_names(conn: Connection, items: list[Activity], today: date) -> list[dict]:
    return [
        {
            "activity": activity,
            "contact_name": contact_name,
            "deal_name": deal_name,
            "added_by": added_by,
            "overdue": activity.follow_up_date is not None and not activity.done and activity.follow_up_date < today,
        }
        for activity, contact_name, deal_name, added_by in names_for(conn, items)
    ]
