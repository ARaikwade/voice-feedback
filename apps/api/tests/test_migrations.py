import pytest
from alembic.config import Config

from alembic import command


@pytest.mark.integration
def test_migrations_match_models(alembic_config: Config) -> None:
    command.check(alembic_config)
