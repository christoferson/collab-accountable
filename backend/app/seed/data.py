"""Sample data, placed relative to a given "today" so every screen has something to show whenever it runs.

Phase 1 covers organizations, contacts and deals. Activities arrive in the next phase.
"""

import calendar
from datetime import date, timedelta
from typing import Any

from sqlalchemy.engine import Connection

from backend.app.domain.entities import ContactStatus
from backend.app.domain.stages import Stage
from backend.app.repositories.reset import delete_all_data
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


def _in_month(today: date, months_back: int, day: int) -> date:
    """A date in the calendar month `months_back` before today's month, never later than today."""
    year, month = today.year, today.month - months_back
    while month < 1:
        year, month = year - 1, month + 12
    chosen = date(year, month, min(day, calendar.monthrange(year, month)[1]))
    return min(chosen, today)


def seed_database(conn: Connection, today: date) -> None:
    """Replaces everything with the sample data, through the services so every rule is applied."""
    delete_all_data(conn)

    organization_ids = [
        organization_service.create_organization(
            conn, {"name": name, "website": website, "industry": industry, "notes": notes}
        ).id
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
        )
        contact_ids_by_organization.setdefault(organization_number, []).append(contact.id)

    def contact_id(organization_number: int, which: int | None) -> int | None:
        if which is None:
            return None
        return contact_ids_by_organization[organization_number][which]

    def add(stage: Stage, organization_number: int, which: int | None, name: str, value: int,
            probability: int | None, close_date: date) -> None:
        data: dict[str, Any] = {
            "name": name,
            "organization_id": organization_ids[organization_number],
            "contact_id": contact_id(organization_number, which),
            "stage": stage,
            "value": value,
            "probability": probability,
            "close_date": close_date,
        }
        deal_service.create_deal(conn, data)

    # New deals go to the top of their column, so each column is added from the bottom up.
    for stage, rows in OPEN_DEALS.items():
        for organization_number, which, name, value, probability, days in reversed(rows):
            add(stage, organization_number, which, name, value, probability, today + timedelta(days=days))
    for organization_number, which, name, value, months_back, day in reversed(WON_DEALS):
        add(Stage.WON, organization_number, which, name, value, None, _in_month(today, months_back, day))
    for organization_number, which, name, value, months_back, day in reversed(LOST_DEALS):
        add(Stage.LOST, organization_number, which, name, value, None, _in_month(today, months_back, day))
