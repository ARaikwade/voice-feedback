"""Add a demo salon for local development: uv run python -m app.seed"""

import uuid

from sqlalchemy.orm import Session

from app.db import SessionLocal
from app.models import Branch, Membership, Organization, Staff, User

# Fixed, so that a second run can tell the salon is already there.
DEMO_ORG_ID = uuid.UUID("00000000-0000-4000-8000-000000000001")

BRANCHES = {
    "Koregaon Park": [("Priya", "Senior stylist"), ("Rahul", "Barber")],
    "Baner": [("Sneha", "Beautician"), ("Imran", "Stylist")],
    "Kothrud": [("Kavita", "Nail artist"), ("Arjun", "Stylist")],
}


def seed(session: Session) -> bool:
    """Add the demo salon without committing. Return False if it already exists."""
    if session.get(Organization, DEMO_ORG_ID) is not None:
        return False

    session.add(Organization(id=DEMO_ORG_ID, name="Demo Salon", owner_language="en", plan="trial"))
    owner = User(id=uuid.uuid4(), name="Demo Owner", email="owner@example.com")
    session.add(owner)
    session.flush()
    session.add(Membership(org_id=DEMO_ORG_ID, user_id=owner.id, role="owner"))

    for branch_name, staff in BRANCHES.items():
        branch = Branch(org_id=DEMO_ORG_ID, name=branch_name, address=f"{branch_name}, Pune")
        session.add(branch)
        session.flush()
        session.add_all(Staff(branch_id=branch.id, name=name, role=role) for name, role in staff)
    session.flush()
    return True


if __name__ == "__main__":
    with SessionLocal.begin() as session:
        added = seed(session)
    print("Added the demo salon." if added else "The demo salon already exists.")
