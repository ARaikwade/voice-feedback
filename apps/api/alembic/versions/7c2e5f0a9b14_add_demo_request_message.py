"""add demo request message

Revision ID: 7c2e5f0a9b14
Revises: 30bb0fc04692
Create Date: 2026-12-30 12:15:00.000000

"""

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "7c2e5f0a9b14"
down_revision: str | Sequence[str] | None = "30bb0fc04692"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""
    op.add_column("demo_requests", sa.Column("message", sa.Text(), nullable=True))


def downgrade() -> None:
    """Downgrade schema."""
    op.drop_column("demo_requests", "message")
