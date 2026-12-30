from fastapi import APIRouter, Response, status

from backend.app.auth.current_user import CurrentUser
from backend.app.db.engine import DbConnection
from backend.app.schemas.contacts import (
    ContactCreate,
    ContactDeleteImpact,
    ContactDetail,
    ContactListItem,
    ContactOut,
    ContactUpdate,
    OrganizationLink,
)
from backend.app.services import contacts as service
from backend.app.services.authors import authors_of

router = APIRouter(prefix="/contacts", tags=["contacts"])


@router.get("", response_model=list[ContactListItem])
def list_contacts(conn: DbConnection) -> list[ContactListItem]:
    return [
        ContactListItem(**ContactOut.model_validate(contact).model_dump(), organization_name=organization_name)
        for contact, organization_name in service.list_contacts(conn)
    ]


@router.post("", response_model=ContactOut, status_code=status.HTTP_201_CREATED)
def create_contact(body: ContactCreate, conn: DbConnection, user: CurrentUser):
    return service.create_contact(conn, body.model_dump(), user.saved_id)


@router.get("/{contact_id}", response_model=ContactDetail)
def get_contact(contact_id: int, conn: DbConnection):
    contact, organization, deals = service.get_contact(conn, contact_id)
    return ContactDetail(
        **ContactOut.model_validate(contact).model_dump(),
        organization=OrganizationLink(id=organization.saved_id, name=organization.name),
        deals=deals,
        **authors_of(conn, contact),
    )


@router.patch("/{contact_id}", response_model=ContactOut)
def update_contact(contact_id: int, body: ContactUpdate, conn: DbConnection, user: CurrentUser):
    return service.update_contact(conn, contact_id, body.model_dump(exclude_unset=True), user.saved_id)


@router.get("/{contact_id}/delete-impact", response_model=ContactDeleteImpact)
def delete_impact(contact_id: int, conn: DbConnection):
    return service.delete_impact(conn, contact_id)


@router.delete("/{contact_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_contact(contact_id: int, conn: DbConnection) -> Response:
    service.delete_contact(conn, contact_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)
