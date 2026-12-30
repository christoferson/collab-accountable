from dataclasses import replace
from typing import Any

from sqlalchemy.engine import Connection

from backend.app import clock
from backend.app.domain.entities import Contact, Deal, Organization
from backend.app.domain.errors import NotFound
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.deals import DealRepository
from backend.app.repositories.organizations import OrganizationRepository


def _require(conn: Connection, organization_id: int) -> Organization:
    organization = OrganizationRepository(conn).get(organization_id)
    if organization is None:
        raise NotFound("That organization does not exist.")
    return organization


def list_organizations(conn: Connection) -> list[tuple[Organization, int, int]]:
    """Each organization with its contact count and deal count."""
    repo = OrganizationRepository(conn)
    counts = repo.counts()
    return [(org, *counts.get(org.id, (0, 0))) for org in repo.list()]


def get_organization(conn: Connection, organization_id: int) -> tuple[Organization, list[Contact], list[Deal]]:
    organization = _require(conn, organization_id)
    contacts = ContactRepository(conn).list(organization_id=organization_id)
    deals = DealRepository(conn).list(organization_id=organization_id)
    return organization, contacts, deals


def create_organization(conn: Connection, data: dict[str, Any], user_id: int) -> Organization:
    organization = Organization(**data, created_at=clock.now(), created_by_id=user_id, updated_by_id=user_id)
    return OrganizationRepository(conn).add(organization)


def update_organization(conn: Connection, organization_id: int, changes: dict[str, Any], user_id: int) -> Organization:
    organization = replace(_require(conn, organization_id), **changes, updated_by_id=user_id)
    OrganizationRepository(conn).update(organization)
    return organization


def delete_impact(conn: Connection, organization_id: int) -> dict[str, int]:
    _require(conn, organization_id)
    return OrganizationRepository(conn).delete_impact(organization_id)


def delete_organization(conn: Connection, organization_id: int) -> None:
    _require(conn, organization_id)
    OrganizationRepository(conn).delete(organization_id)
