"""users, who added and changed each record, and row-level security

Revision ID: 0002
Revises: 0001
Create Date: 2026-12-29

"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

RECORD_TABLES = ("organizations", "contacts", "deals", "activities")
AUTHOR_COLUMNS = ("created_by_id", "updated_by_id")


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("auth_id", sa.String(length=64), nullable=True),
        sa.Column("email", sa.String(length=254), nullable=False),
        sa.Column("name", sa.String(length=200), nullable=True),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_users")),
        sa.UniqueConstraint("auth_id", name=op.f("uq_users_auth_id")),
    )
    # Empty for the rows that are already there, which the app shows as "Unknown".
    for table in RECORD_TABLES:
        with op.batch_alter_table(table) as batch_op:
            for column in AUTHOR_COLUMNS:
                batch_op.add_column(sa.Column(column, sa.Integer(), nullable=True))
                batch_op.create_foreign_key(op.f(f"fk_{table}_{column}_users"), "users", [column], ["id"])
                batch_op.create_index(f"ix_{table}_{column}", [column])

    # On Supabase the publishable key can reach any table without row-level security. With it on and no policies,
    # only the tables' owner, which is the backend, can read or change a row. SQLite has no such thing.
    if op.get_context().dialect.name == "postgresql":
        for table in ("alembic_version", "users", *RECORD_TABLES):
            op.execute(f"ALTER TABLE {table} ENABLE ROW LEVEL SECURITY")


def downgrade() -> None:
    for table in RECORD_TABLES:
        with op.batch_alter_table(table) as batch_op:
            for column in AUTHOR_COLUMNS:
                batch_op.drop_index(f"ix_{table}_{column}")
                batch_op.drop_constraint(op.f(f"fk_{table}_{column}_users"), type_="foreignkey")
                batch_op.drop_column(column)
    op.drop_table("users")
