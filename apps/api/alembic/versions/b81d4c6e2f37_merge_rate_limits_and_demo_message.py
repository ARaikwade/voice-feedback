"""merge rate limits and demo request message

Revision ID: b81d4c6e2f37
Revises: 965a1238babb, 7c2e5f0a9b14
Create Date: 2026-12-30 12:30:00.000000

"""

from collections.abc import Sequence
from typing import Union

import sqlalchemy as sa

from alembic import op

# revision identifiers, used by Alembic.
revision: str = "b81d4c6e2f37"
down_revision: str | Sequence[str] | None = ("965a1238babb", "7c2e5f0a9b14")
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    """Upgrade schema."""


def downgrade() -> None:
    """Downgrade schema."""
