from fastapi import APIRouter

from backend.app.db.engine import DbConnection
from backend.app.schemas.activities import ActivityListItem, ActivityOut
from backend.app.schemas.dashboard import Dashboard
from backend.app.services import dashboard as service

router = APIRouter(prefix="/dashboard", tags=["dashboard"])


def _items(rows: list[dict]) -> list[ActivityListItem]:
    return [
        ActivityListItem(
            **ActivityOut.model_validate(row["activity"]).model_dump(),
            contact_name=row["contact_name"],
            deal_name=row["deal_name"],
            added_by=row["added_by"],
            overdue=row["overdue"],
        )
        for row in rows
    ]


@router.get("", response_model=Dashboard)
def read_dashboard(conn: DbConnection) -> Dashboard:
    data = service.build_dashboard(conn)
    return Dashboard(
        summary=data["summary"],
        months=data["months"],
        funnel=data["funnel"],
        follow_ups=_items(data["follow_ups"]),
        recent_activity=_items(data["recent_activity"]),
    )
