from fastapi import APIRouter, Response, status

from backend.app import clock
from backend.app.auth.current_user import CurrentUser
from backend.app.db.engine import DbConnection
from backend.app.schemas.activities import ActivityCreate, ActivityListItem, ActivityOut, ActivityUpdate
from backend.app.services import activities as service
from backend.app.services.activity_names import names_for

router = APIRouter(prefix="/activities", tags=["activities"])


def _item(activity, contact_name, deal_name, added_by) -> ActivityListItem:
    overdue = activity.follow_up_date is not None and not activity.done and activity.follow_up_date < clock.today()
    return ActivityListItem(
        **ActivityOut.model_validate(activity).model_dump(),
        contact_name=contact_name,
        deal_name=deal_name,
        added_by=added_by,
        overdue=overdue,
    )


@router.get("", response_model=list[ActivityListItem])
def timeline(conn: DbConnection, contact_id: int | None = None, deal_id: int | None = None):
    return [_item(*row) for row in service.timeline(conn, contact_id, deal_id)]


@router.post("", response_model=ActivityListItem, status_code=status.HTTP_201_CREATED)
def log_activity(body: ActivityCreate, conn: DbConnection, user: CurrentUser):
    activity = service.log_activity(conn, body.model_dump(), user.saved_id)
    return _item(*names_for(conn, [activity])[0])


@router.patch("/{activity_id}", response_model=ActivityListItem)
def update_activity(activity_id: int, body: ActivityUpdate, conn: DbConnection, user: CurrentUser):
    activity = service.update_activity(conn, activity_id, body.model_dump(exclude_unset=True), user.saved_id)
    return _item(*names_for(conn, [activity])[0])


@router.delete("/{activity_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_activity(activity_id: int, conn: DbConnection) -> Response:
    service.delete_activity(conn, activity_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
