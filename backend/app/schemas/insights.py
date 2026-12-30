from datetime import date

from backend.app.domain.stages import Stage
from backend.app.schemas.common import ResponseBody


class ForecastDeal(ResponseBody):
    id: int
    name: str
    organization_name: str
    stage: Stage
    value: int
    probability: int
    close_date: date


class ForecastGroup(ResponseBody):
    """Money is whole US dollars."""

    expected_revenue: int
    deals: list[ForecastDeal]


class ForecastMonth(ForecastGroup):
    month: str  # "2026-06"


class Forecast(ResponseBody):
    total: int
    six_months: int
    late: ForecastGroup
    months: list[ForecastMonth]  # this month and the next five
    later: ForecastGroup


class ColdDeal(ResponseBody):
    id: int
    name: str
    organization_name: str
    stage: Stage
    days_quiet: int
    expected_revenue: int


class GoingCold(ResponseBody):
    cold_after_days: int
    deals: list[ColdDeal]
