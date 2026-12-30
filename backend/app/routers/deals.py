from fastapi import APIRouter, Response, status

from backend.app.auth.current_user import CurrentUser
from backend.app.db.engine import DbConnection
from backend.app.schemas.contacts import OrganizationLink
from backend.app.schemas.deals import (
    ContactLink,
    DealCreate,
    DealDeleteImpact,
    DealDetail,
    DealListItem,
    DealMove,
    DealOut,
    DealUpdate,
)
from backend.app.services import deals as service
from backend.app.services import pipeline
from backend.app.services.authors import authors_of

router = APIRouter(prefix="/deals", tags=["deals"])


@router.get("", response_model=list[DealListItem])
def list_deals(conn: DbConnection) -> list[DealListItem]:
    return [
        DealListItem(
            **DealOut.model_validate(deal).model_dump(),
            organization_name=organization_name,
            contact_name=contact_name,
        )
        for deal, organization_name, contact_name in service.list_deals(conn)
    ]


@router.post("", response_model=DealOut, status_code=status.HTTP_201_CREATED)
def create_deal(body: DealCreate, conn: DbConnection, user: CurrentUser):
    return service.create_deal(conn, body.model_dump(), user.saved_id)


@router.get("/{deal_id}", response_model=DealDetail)
def get_deal(deal_id: int, conn: DbConnection):
    deal, organization, contact = service.get_deal(conn, deal_id)
    return DealDetail(
        **DealOut.model_validate(deal).model_dump(),
        organization=OrganizationLink(id=organization.saved_id, name=organization.name),
        contact=ContactLink(id=contact.saved_id, name=contact.name) if contact else None,
        **authors_of(conn, deal),
    )


@router.patch("/{deal_id}", response_model=DealOut)
def update_deal(deal_id: int, body: DealUpdate, conn: DbConnection, user: CurrentUser):
    return pipeline.update_deal(conn, deal_id, body.model_dump(exclude_unset=True), user.saved_id)


@router.post("/{deal_id}/move", response_model=DealOut)
def move_deal(deal_id: int, body: DealMove, conn: DbConnection, user: CurrentUser):
    return pipeline.move_deal(conn, deal_id, body.stage, body.index, user.saved_id)


@router.get("/{deal_id}/delete-impact", response_model=DealDeleteImpact)
def delete_impact(deal_id: int, conn: DbConnection):
    return service.delete_impact(conn, deal_id)


@router.delete("/{deal_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_deal(deal_id: int, conn: DbConnection) -> Response:
    service.delete_deal(conn, deal_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
