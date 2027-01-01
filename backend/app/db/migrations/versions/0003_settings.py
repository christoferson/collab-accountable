"""the company settings

Revision ID: 0003
Revises: 0002
Create Date: 2027-01-01

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    settings = op.create_table(
        "settings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("company_name", sa.String(length=100), nullable=True),
        sa.Column("cold_after_days", sa.Integer(), nullable=False),
        sa.Column("updated_by_id", sa.Integer(), nullable=True),
        sa.Column("updated_at", sa.DateTime(), nullable=True),
        sa.CheckConstraint(sa.column("id") == 1, name=op.f("ck_settings_one_row")),
        sa.CheckConstraint(
            sa.column("cold_after_days").between(1, 365), name=op.f("ck_settings_cold_after_days_range")
        ),
        sa.ForeignKeyConstraint(["updated_by_id"], ["users.id"], name=op.f("fk_settings_updated_by_id_users")),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_settings")),
    )
    op.create_index("ix_settings_updated_by_id", "settings", ["updated_by_id"])
    op.bulk_insert(settings, [{"id": 1, "cold_after_days": 21}])

    if op.get_context().dialect.name == "postgresql":
        op.execute("ALTER TABLE settings ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    op.drop_table("settings")
