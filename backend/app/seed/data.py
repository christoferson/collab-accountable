"""Sample data, placed relative to a given "today" so every screen has something to show whenever it runs."""

import calendar
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

from sqlalchemy.engine import Connection

from backend.app.domain.entities import Activity, ActivityType, ContactStatus, Deal, User
from backend.app.domain.stages import Stage, stage_name
from backend.app.repositories.activities import ActivityRepository
from backend.app.repositories.reset import delete_all_data
from backend.app.repositories.users import UserRepository
from backend.app.services import activities as activity_service
from backend.app.services import contacts as contact_service
from backend.app.services import deals as deal_service
from backend.app.services import organizations as organization_service

ORGANIZATIONS = [
    ("Northwind Logistics", "northwind-logistics.example.com", "Logistics", "Regional freight, 40 trucks."),
    ("Bluebird Health", "bluebirdhealth.example.com", "Healthcare", "Group of four clinics."),
    ("Harbor & Vale Law", "harborvale.example.com", "Legal services", None),
    ("Pinecrest Foods", "pinecrestfoods.example.com", "Food and beverage", "Wholesale and two cafes."),
    ("Kestrel Software", "kestrel.example.com", "Software", "Series A, 25 staff."),
    ("Ridgeline Construction", "ridgelinebuild.example.com", "Construction", None),
    ("Meadowbrook Schools", "meadowbrook.example.com", "Education", "District of six schools."),
    ("Solstice Energy", "solstice-energy.example.com", "Energy", "Rooftop solar installer."),
]

# (organization number, name, job title, status)
CONTACTS = [
    (0, "Dana Whitfield", "Operations Director", "customer"),
    (0, "Marcus Odell", "Fleet Manager", "qualified"),
    (0, "Priya Raman", "Finance Lead", "lead"),
    (1, "Elena Park", "Practice Manager", "customer"),
    (1, "Tom Becker", "IT Manager", "qualified"),
    (1, "Grace Lindqvist", "Clinic Director", "lead"),
    (2, "Samuel Greer", "Managing Partner", "customer"),
    (2, "Hannah Voss", "Office Manager", "qualified"),
    (2, "Ravi Anand", "Associate", "lead"),
    (3, "Lucia Moretti", "Owner", "customer"),
    (3, "Ben Okafor", "Purchasing Manager", "qualified"),
    (4, "Chloe Brandt", "Head of Operations", "customer"),
    (4, "Jonas Weber", "CTO", "qualified"),
    (4, "Mina Sato", "Office Lead", "lead"),
    (5, "Frank Delgado", "General Manager", "customer"),
    (5, "Alice Turner", "Project Coordinator", "lead"),
    (6, "Dr. Nora Fitch", "Superintendent", "qualified"),
    (6, "Leo Hartman", "Business Manager", "lead"),
    (7, "Isabel Cruz", "Sales Director", "customer"),
    (7, "Owen Pike", "Operations Lead", "qualified"),
]

# Open deals: (organization number, which of that organization's contacts or None, name, value, probability or
# None for the stage's usual value, days from today until the close date; negative means late)
OPEN_DEALS: dict[Stage, list[tuple[int, int | None, str, int, int | None, int]]] = {
    Stage.NEW: [
        (3, 0, "Warehouse scheduling pilot", 9_000, None, 75),
        (6, 1, "Parent portal licences", 14_500, None, 60),
        (2, None, "Case tracking set-up", 7_800, None, 82),
        (5, 1, "Site photo archive", 5_200, None, -5),
    ],
    Stage.QUALIFIED: [
        (1, 1, "Patient reminders add-on", 21_000, None, 38),
        (4, 1, "Team seats, 30 users", 18_600, None, 45),
        (7, 1, "Installer scheduling tool", 26_000, None, 52),
        (0, 2, "Invoice automation", 12_400, None, -12),
    ],
    Stage.PROPOSAL: [
        (0, 1, "Fleet tracking rollout", 48_000, None, 21),
        (1, 0, "Clinic booking system", 36_500, 50, 28),
        (3, 1, "Supplier ordering portal", 22_000, None, 33),
        (4, 0, "Analytics package", 31_000, None, -3),
    ],
    Stage.NEGOTIATION: [
        (2, 0, "Document management", 29_000, None, 9),
        (7, 0, "Crew app, annual plan", 54_000, 75, 14),
        (5, 0, "Project bidding suite", 41_500, None, 18),
    ],
}

# Won and Lost deals: (organization number, contact number or None, name, value, months back, day of month)
WON_DEALS = [
    (0, 0, "Dispatch dashboard", 34_000, 0, 3),
    (4, 0, "Support desk licences", 16_800, 0, 9),
    (1, 0, "Records migration", 27_500, 0, 12),
    (2, 0, "Billing integration", 19_200, 1, 4),
    (7, 0, "Quote generator", 23_400, 1, 17),
    (3, 0, "Inventory sync", 15_600, 2, 6),
    (5, 0, "Equipment tracker", 38_000, 2, 21),
    (6, None, "Attendance reporting", 11_900, 3, 8),
    (0, 0, "Driver mobile app", 42_500, 3, 19),
    (4, 0, "Single sign-on set-up", 9_800, 4, 11),
    (1, 0, "Telehealth add-on", 31_200, 4, 24),
    (7, 0, "Permit tracking", 17_300, 5, 7),
]

LOST_DEALS = [
    (2, 1, "Client intake forms", 8_600, 1, 10),
    (3, 1, "Loyalty app", 12_900, 2, 14),
    (5, 1, "Subcontractor portal", 24_000, 4, 5),
    (6, 0, "Gradebook upgrade", 18_400, 5, 15),
]


# The stage a deal came from, for the stage-change entry on its timeline.
CAME_FROM = {
    Stage.QUALIFIED: Stage.NEW,
    Stage.PROPOSAL: Stage.QUALIFIED,
    Stage.NEGOTIATION: Stage.PROPOSAL,
    Stage.WON: Stage.NEGOTIATION,
    Stage.LOST: Stage.PROPOSAL,
}

# Logged activities: (belongs to, which one, type, description, days ago, follow-up days from today or None, done)
# "contact" refers to (organization number, contact number). "deal" refers to a deal name.
LOGGED = [
    (
        "contact",
        (0, 0),
        "call",
        "Went through the dispatch dashboard results. Happy with the weekly report.",
        3,
        12,
        False,
    ),
    ("contact", (1, 1), "email", "Sent the integration checklist for the reminders add-on.", 5, 2, False),
    (
        "deal",
        "Fleet tracking rollout",
        "call",
        "Walked the proposal through with Marcus. Asked about install dates.",
        4,
        6,
        False,
    ),
    ("deal", "Clinic booking system", "email", "Sent the revised quote at 36,500 USD.", 6, 4, False),
    ("deal", "Document management", "note", "Legal wants a data export clause. Checking with our side.", 2, 1, False),
    ("contact", (7, 0), "call", "Checked in before the annual plan decision.", 8, 9, False),
    ("deal", "Invoice automation", "email", "Asked for the finance sign-off. No reply yet.", 20, -5, False),
    ("contact", (3, 1), "call", "Left a voicemail about the supplier portal.", 15, -2, False),
    ("deal", "Analytics package", "note", "Waiting on their IT review of the data sources.", 18, -9, False),
    ("contact", (4, 0), "email", "Sent the signed single sign-on paperwork back.", 40, -30, True),
    ("deal", "Telehealth add-on", "call", "Kick-off call booked with the clinic team.", 33, -20, True),
    ("contact", (2, 0), "note", "Prefers email to calls, and mornings.", 12, -1, True),
    ("contact", (5, 0), "call", "Intro call. Interested in bid tracking for 2027.", 30, None, False),
    ("contact", (6, 1), "email", "Shared a case study from another district.", 22, None, False),
    ("deal", "Case tracking set-up", "note", "Short list of three vendors. We are one of them.", 10, None, False),
    ("deal", "Warehouse scheduling pilot", "call", "Discovery call. Two warehouses, 14 staff.", 7, None, False),
    ("deal", "Team seats, 30 users", "email", "Sent pricing for 30 and 50 seats.", 14, None, False),
    ("deal", "Crew app, annual plan", "note", "Isabel is the sponsor. Budget approved in principle.", 9, None, False),
    ("contact", (0, 2), "note", "Finance lead for invoicing. Cc her on quotes.", 45, None, False),
    ("deal", "Permit tracking", "email", "Sent the welcome pack and support contacts.", 25, None, False),
]


def _in_month(today: date, months_back: int, day: int) -> date:
    """A date in the calendar month `months_back` before today's month, never later than today."""
    year, month = today.year, today.month - months_back
    while month < 1:
        year, month = year - 1, month + 12
    chosen = date(year, month, min(day, calendar.monthrange(year, month)[1]))
    return min(chosen, today)


SAMPLE_AUTHOR = "Sample data"


def _sample_author_id(conn: Connection) -> int:
    repo = UserRepository(conn)
    author = repo.find_without_sign_in(SAMPLE_AUTHOR) or repo.add(User(email="", name=SAMPLE_AUTHOR))
    return author.saved_id


def seed_database(conn: Connection, today: date) -> None:
    """Replaces everything with the sample data, through the services so every rule is applied."""
    delete_all_data(conn)
    author_id = _sample_author_id(conn)

    organization_ids = [
        organization_service.create_organization(
            conn, {"name": name, "website": website, "industry": industry, "notes": notes}, author_id
        ).saved_id
        for name, website, industry, notes in ORGANIZATIONS
    ]

    contact_ids_by_organization: dict[int, list[int]] = {}
    for organization_number, name, job_title, status in CONTACTS:
        first = name.split()[-2 if name.startswith("Dr.") else 0].lower().replace(".", "")
        last = name.split()[-1].lower()
        domain = ORGANIZATIONS[organization_number][1]
        contact = contact_service.create_contact(
            conn,
            {
                "name": name,
                "organization_id": organization_ids[organization_number],
                "status": ContactStatus(status),
                "email": f"{first}.{last}@{domain}",
                "phone": f"555-01{len(contact_ids_by_organization.get(organization_number, [])) + organization_number * 10:02d}",
                "job_title": job_title,
            },
            author_id,
        )
        contact_ids_by_organization.setdefault(organization_number, []).append(contact.saved_id)

    def contact_id(organization_number: int, which: int | None) -> int | None:
        if which is None:
            return None
        return contact_ids_by_organization[organization_number][which]

    deals_by_name: dict[str, Deal] = {}

    def add(
        stage: Stage,
        organization_number: int,
        which: int | None,
        name: str,
        value: int,
        probability: int | None,
        close_date: date,
    ) -> None:
        data: dict[str, Any] = {
            "name": name,
            "organization_id": organization_ids[organization_number],
            "contact_id": contact_id(organization_number, which),
            "stage": stage,
            "value": value,
            "probability": probability,
            "close_date": close_date,
        }
        deals_by_name[name] = deal_service.create_deal(conn, data, author_id)

    # New deals go to the top of their column, so each column is added from the bottom up.
    for stage, rows in OPEN_DEALS.items():
        for organization_number, which, name, value, probability, days in reversed(rows):
            add(stage, organization_number, which, name, value, probability, today + timedelta(days=days))
    for organization_number, which, name, value, months_back, day in reversed(WON_DEALS):
        add(Stage.WON, organization_number, which, name, value, None, _in_month(today, months_back, day))
    for organization_number, which, name, value, months_back, day in reversed(LOST_DEALS):
        add(Stage.LOST, organization_number, which, name, value, None, _in_month(today, months_back, day))

    _add_activities(conn, today, deals_by_name, contact_id, author_id)


def _at(day: date) -> datetime:
    return datetime.combine(day, time(9, 30), tzinfo=UTC)


def _add_activities(conn: Connection, today: date, deals_by_name: dict[str, Deal], contact_id, author_id: int) -> None:
    repo = ActivityRepository(conn)

    # One stage-change entry per deal that is past New. Closed deals moved on their close date.
    open_index = 0
    for deal in deals_by_name.values():
        if deal.stage == Stage.NEW:
            continue
        if deal.stage in (Stage.WON, Stage.LOST):
            moved_on = deal.close_date
        else:
            open_index += 1
            moved_on = today - timedelta(days=2 + 3 * open_index)
        old = CAME_FROM[deal.stage]
        repo.add(
            Activity(
                type=ActivityType.STAGE_CHANGE,
                deal_id=deal.id,
                description=f"Moved from {stage_name(old)} to {stage_name(deal.stage)}",
                occurred_at=_at(moved_on),
                created_by_id=author_id,
                updated_by_id=author_id,
            )
        )

    for belongs_to, ref, kind, description, days_ago, follow_up_in, done in LOGGED:
        data = {
            "type": ActivityType(kind),
            "description": description,
            "occurred_at": _at(today - timedelta(days=days_ago)),
            "follow_up_date": None if follow_up_in is None else today + timedelta(days=follow_up_in),
        }
        match belongs_to, ref:
            case "contact", (organization_number, which):
                data["contact_id"] = contact_id(organization_number, which)
            case "deal", str(deal_name):
                data["deal_id"] = deals_by_name[deal_name].saved_id
        activity = activity_service.log_activity(conn, data, author_id)
        if done:
            activity_service.update_activity(conn, activity.saved_id, {"done": True}, author_id)
