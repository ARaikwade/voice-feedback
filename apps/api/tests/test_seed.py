import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Membership, Organization
from app.owner_queries import OwnerQueries
from app.seed import DEMO_ORG_ID, seed


@pytest.mark.integration
def test_seed_adds_one_salon_once(session: Session) -> None:
    assert seed(session) is True
    assert seed(session) is False

    assert len(session.scalars(select(Organization)).all()) == 1
    owner = session.scalars(select(Membership)).one()
    queries = OwnerQueries(session, user_id=owner.user_id, org_id=DEMO_ORG_ID)
    assert len(queries.branches()) == 3
    assert len(queries.staff()) == 6
