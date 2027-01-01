"""Plans an import against what is already there, and saves it through the services the screens use."""

from collections.abc import Mapping

from sqlalchemy.engine import Connection

from backend.app.domain.errors import ValidationFailed
from backend.app.domain.stages import Stage
from backend.app.importer.files import Table
from backend.app.importer.plan import STAGE_GUESSES, Existing, Plan, Ref, make_plan
from backend.app.repositories.contacts import ContactRepository
from backend.app.repositories.deals import DealRepository
from backend.app.repositories.organizations import OrganizationRepository
from backend.app.services import contacts as contact_service
from backend.app.services import deals as deal_service
from backend.app.services import organizations as organization_service


def plan_import(conn: Connection, tables: Mapping[str, Table]) -> Plan:
    existing = Existing(
        OrganizationRepository(conn).list(), ContactRepository(conn).list(), DealRepository(conn).list()
    )
    return make_plan(tables, existing)


def stage_for(name: str, choices: Mapping[str, Stage]) -> Stage | None:
    return choices.get(name) or STAGE_GUESSES.get(name)


def _saved_id(ref: Ref, added: list[int]) -> int:
    if ref.saved_id is not None:
        return ref.saved_id
    assert ref.new is not None
    return added[ref.new]


def run_import(conn: Connection, tables: Mapping[str, Table], choices: Mapping[str, Stage], user_id: int) -> Plan:
    """Everything is saved in the request's one transaction, or nothing is."""
    # Taken before the records are read, so that two imports take turns.
    DealRepository(conn).lock_all()
    plan = plan_import(conn, tables)
    unchosen = [written for name, (written, _) in plan.stages.items() if not stage_for(name, choices)]
    if unchosen:
        raise ValidationFailed({"stages": f"Choose a stage for {', '.join(unchosen)}."})

    organization_ids = [
        organization_service.create_organization(conn, values, user_id).saved_id for values in plan.organizations
    ]
    contact_ids = []
    for contact in plan.contacts:
        values = {**contact.values, "organization_id": _saved_id(contact.organization, organization_ids)}
        contact_ids.append(contact_service.create_contact(conn, values, user_id).saved_id)
    # Each new deal goes to the top of its column, so the last row is added first.
    for deal in reversed(plan.deals):
        values = {
            **deal.values,
            "organization_id": _saved_id(deal.organization, organization_ids),
            "contact_id": _saved_id(deal.contact, contact_ids) if deal.contact else None,
            "stage": stage_for(deal.stage, choices),
        }
        deal_service.create_deal(conn, values, user_id)
    return plan
