from sqlalchemy import (
    Boolean,
    CheckConstraint,
    Column,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    UniqueConstraint,
    and_,
    column,
    or_,
)

from backend.app.domain.entities import ActivityType, ContactStatus
from backend.app.domain.stages import Stage

# Named constraints let Alembic change them later, which SQLite needs in batch mode.
NAMING_CONVENTION = {
    "ix": "ix_%(table_name)s_%(column_0_N_name)s",
    "uq": "uq_%(table_name)s_%(column_0_N_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}

metadata = MetaData(naming_convention=NAMING_CONVENTION)


def _one_of(name: str, values: list[str]) -> CheckConstraint:
    return CheckConstraint(column(name).in_(values), name=f"{name}_allowed")


def _authors(table: str) -> tuple:
    """Who added a row and who last changed it. Empty only for rows made before people signed in."""
    names = ("created_by_id", "updated_by_id")
    return tuple(Column(name, ForeignKey("users.id")) for name in names) + tuple(
        Index(f"ix_{table}_{name}", name) for name in names
    )


# Everyone who has signed in, and one row with no auth_id that the sample data is added by.
users = Table(
    "users",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("auth_id", String(64)),
    Column("email", String(254), nullable=False),
    Column("name", String(200)),
    UniqueConstraint("auth_id"),
)

# Times are stored in UTC without a zone. Dates are plain calendar dates.
organizations = Table(
    "organizations",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("website", String(300)),
    Column("industry", String(100)),
    Column("notes", Text),
    Column("created_at", DateTime, nullable=False),
    *_authors("organizations"),
)

contacts = Table(
    "contacts",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("email", String(254)),
    Column("phone", String(50)),
    Column("job_title", String(100)),
    Column("status", String(20), nullable=False),
    Column("organization_id", ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
    Column("created_at", DateTime, nullable=False),
    _one_of("status", [s.value for s in ContactStatus]),
    Index("ix_contacts_organization_id", "organization_id"),
    *_authors("contacts"),
)

deals = Table(
    "deals",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("name", String(200), nullable=False),
    Column("organization_id", ForeignKey("organizations.id", ondelete="CASCADE"), nullable=False),
    Column("contact_id", ForeignKey("contacts.id", ondelete="SET NULL")),
    Column("stage", String(20), nullable=False),
    Column("value", Integer, nullable=False),
    Column("probability", Integer, nullable=False),
    Column("close_date", Date, nullable=False),
    # Order within the stage, 0 is the top. Not unique: the move function renumbers a column in one go.
    Column("position", Integer, nullable=False),
    Column("created_at", DateTime, nullable=False),
    _one_of("stage", [s.value for s in Stage]),
    CheckConstraint(column("probability").between(0, 100), name="probability_range"),
    CheckConstraint(column("value") >= 0, name="value_not_negative"),
    Index("ix_deals_organization_id", "organization_id"),
    Index("ix_deals_contact_id", "contact_id"),
    Index("ix_deals_stage_position", "stage", "position"),
    *_authors("deals"),
)

activities = Table(
    "activities",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("type", String(20), nullable=False),
    Column("contact_id", ForeignKey("contacts.id", ondelete="CASCADE")),
    Column("deal_id", ForeignKey("deals.id", ondelete="CASCADE")),
    Column("description", Text, nullable=False),
    Column("occurred_at", DateTime, nullable=False),
    Column("follow_up_date", Date),
    Column("done", Boolean, nullable=False, server_default="0"),
    _one_of("type", [t.value for t in ActivityType]),
    CheckConstraint(
        or_(
            and_(column("contact_id").is_not(None), column("deal_id").is_(None)),
            and_(column("contact_id").is_(None), column("deal_id").is_not(None)),
        ),
        name="exactly_one_parent",
    ),
    Index("ix_activities_contact_id", "contact_id"),
    Index("ix_activities_deal_id", "deal_id"),
    Index("ix_activities_follow_up_date_done", "follow_up_date", "done"),
    *_authors("activities"),
)

# The company's own settings: one row, which the migration that creates the table adds.
settings = Table(
    "settings",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("company_name", String(100)),
    Column("cold_after_days", Integer, nullable=False),
    # Both empty until someone saves.
    Column("updated_by_id", ForeignKey("users.id")),
    Column("updated_at", DateTime),
    CheckConstraint(column("id") == 1, name="one_row"),
    CheckConstraint(column("cold_after_days").between(1, 365), name="cold_after_days_range"),
    Index("ix_settings_updated_by_id", "updated_by_id"),
)
