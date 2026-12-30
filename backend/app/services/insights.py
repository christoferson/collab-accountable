"""The revenue forecast: open deals placed by when they are due to close."""

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.months import first_of_month
from backend.app.domain.pipeline import expected_revenue_by_group
from backend.app.domain.stages import is_open
from backend.app.services.deals import list_deals

MONTHS_AHEAD = 6


def build_forecast(conn: Connection) -> dict:
    today = clock.today()
    months = [first_of_month(today, ahead) for ahead in range(MONTHS_AHEAD)]
    after_last = first_of_month(today, MONTHS_AHEAD)

    open_deals = sorted(
        (row for row in list_deals(conn) if is_open(row[0].stage)), key=lambda row: (row[0].close_date, row[0].name)
    )
    late = [row for row in open_deals if row[0].close_date < today]
    due = [row for row in open_deals if row[0].close_date >= today]
    by_month = [[row for row in due if first_of_month(row[0].close_date) == month] for month in months]
    later = [row for row in due if row[0].close_date >= after_last]

    groups = [late, *by_month, later]
    amounts = expected_revenue_by_group([(deal.value, deal.probability) for deal, *_ in group] for group in groups)
    late_part, *month_parts, later_part = [
        {
            "expected_revenue": amount,
            "deals": [
                {
                    "id": deal.id,
                    "name": deal.name,
                    "organization_name": organization_name,
                    "stage": deal.stage,
                    "value": deal.value,
                    "probability": deal.probability,
                    "close_date": deal.close_date,
                }
                for deal, organization_name, _ in group
            ],
        }
        for group, amount in zip(groups, amounts, strict=True)
    ]
    return {
        "total": sum(amounts),
        "six_months": sum(amounts[1:-1]),
        "late": late_part,
        "months": [{"month": month.strftime("%Y-%m"), **part} for month, part in zip(months, month_parts, strict=True)],
        "later": later_part,
    }
