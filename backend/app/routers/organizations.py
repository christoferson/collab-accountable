from fastapi import APIRouter, Response, status

from backend.app.auth.current_user import CurrentUser
from backend.app.db.engine import DbConnection
from backend.app.schemas.organizations import (
    OrganizationCreate,
    OrganizationDeleteImpact,
    OrganizationDetail,
    OrganizationListItem,
    OrganizationOut,
    OrganizationUpdate,
)
from backend.app.services import organizations as service
from backend.app.services.authors import authors_of

router = APIRouter(prefix="/organizations", tags=["organizations"])


@router.get("", response_model=list[OrganizationListItem])
def list_organizations(conn: DbConnection) -> list[OrganizationListItem]:
    return [
        OrganizationListItem(
            **OrganizationOut.model_validate(org).model_dump(), contact_count=contacts, deal_count=deals
        )
        for org, contacts, deals in service.list_organizations(conn)
    ]


@router.post("", response_model=OrganizationOut, status_code=status.HTTP_201_CREATED)
def create_organization(body: OrganizationCreate, conn: DbConnection, user: CurrentUser):
    return service.create_organization(conn, body.model_dump(), user.saved_id)


@router.get("/{organization_id}", response_model=OrganizationDetail)
def get_organization(organization_id: int, conn: DbConnection):
    organization, contacts, deals = service.get_organization(conn, organization_id)
    return OrganizationDetail(
        **OrganizationOut.model_validate(organization).model_dump(),
        contacts=contacts,
        deals=deals,
        **authors_of(conn, organization),
    )


@router.patch("/{organization_id}", response_model=OrganizationOut)
def update_organization(organization_id: int, body: OrganizationUpdate, conn: DbConnection, user: CurrentUser):
    changes = body.model_dump(exclude_unset=True)
    return service.update_organization(conn, organization_id, changes, user.saved_id)


@router.get("/{organization_id}/delete-impact", response_model=OrganizationDeleteImpact)
def delete_impact(organization_id: int, conn: DbConnection):
    return service.delete_impact(conn, organization_id)


@router.delete("/{organization_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_organization(organization_id: int, conn: DbConnection) -> Response:
    service.delete_organization(conn, organization_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
