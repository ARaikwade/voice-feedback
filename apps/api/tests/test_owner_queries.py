"""Every query in OwnerQueries must return only the caller's organization's rows."""

import inspect
import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import UTC, date, datetime
from typing import Any

import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models import (
    AuditLog,
    Branch,
    Feedback,
    Membership,
    Organization,
    QrCode,
    Staff,
    Subscription,
    Usage,
    User,
    WeeklyReport,
)
from app.owner_queries import NotAnOwnerError, OwnerQueries


@dataclass
class Tenant:
    """An organization with one row in each table, and a manager besides the owner."""

    org: Organization
    owner: User
    manager: User
    memberships: list[Membership]
    branch: Branch
    staff: Staff
    qr_code: QrCode
    feedback: Feedback
    report: WeeklyReport
    subscription: Subscription
    usage: Usage
    audit_entry: AuditLog


def add_tenant(session: Session, name: str) -> Tenant:
    def save[T](row: T) -> T:
        session.add(row)
        session.flush()
        return row

    org = save(Organization(name=name, owner_language="en", plan="trial"))
    owner = save(User(name=f"{name} owner", email=f"owner@{name}.example"))
    manager = save(User(name=f"{name} manager", email=f"manager@{name}.example"))
    branch = save(Branch(org_id=org.id, name=name))
    staff = save(Staff(branch_id=branch.id, name=name))
    qr_code = save(QrCode(short_code=name, branch_id=branch.id, staff_id=staff.id))
    return Tenant(
        org=org,
        owner=owner,
        manager=manager,
        memberships=[
            save(Membership(org_id=org.id, user_id=owner.id, role="owner")),
            save(
                Membership(org_id=org.id, user_id=manager.id, role="manager", branch_id=branch.id)
            ),
        ],
        branch=branch,
        staff=staff,
        qr_code=qr_code,
        feedback=save(Feedback(qr_code_id=qr_code.id, branch_id=branch.id, consent_version="1")),
        report=save(
            WeeklyReport(branch_id=branch.id, week_start=date(2026, 1, 5), content="Report")
        ),
        subscription=save(
            Subscription(
                org_id=org.id, razorpay_subscription_id=f"sub_{name}", plan="p", status="active"
            )
        ),
        usage=save(Usage(org_id=org.id, month=date(2026, 1, 1))),
        audit_entry=save(AuditLog(org_id=org.id, user_id=owner.id, action="test")),
    )


@pytest.fixture
def mine(session: Session) -> Tenant:
    return add_tenant(session, "mine")


@pytest.fixture
def other(session: Session) -> Tenant:
    return add_tenant(session, "other")


def queries_for(session: Session, tenant: Tenant) -> OwnerQueries:
    return OwnerQueries(session, user_id=tenant.owner.id, org_id=tenant.org.id)


# Method name -> the rows it should return for a tenant.
LISTS: dict[str, Callable[[Tenant], list[Any]]] = {
    "memberships": lambda t: t.memberships,
    "branches": lambda t: [t.branch],
    "staff": lambda t: [t.staff],
    "qr_codes": lambda t: [t.qr_code],
    "feedback": lambda t: [t.feedback],
    "weekly_reports": lambda t: [t.report],
    "usage": lambda t: [t.usage],
    "audit_log": lambda t: [t.audit_entry],
}
SINGLETONS: dict[str, Callable[[Tenant], Any]] = {
    "organization": lambda t: t.org,
    "subscription": lambda t: t.subscription,
}
# These take an id, which a caller could swap for another organization's.
LOOKUPS: dict[str, Callable[[Tenant], Any]] = {
    "branch": lambda t: t.branch,
    "staff_member": lambda t: t.staff,
    "qr_code": lambda t: t.qr_code,
    "feedback_item": lambda t: t.feedback,
}


def test_every_owner_query_has_a_scoping_test() -> None:
    methods = {
        name
        for name, _ in inspect.getmembers(OwnerQueries, inspect.isfunction)
        if not name.startswith("_")
    }

    assert methods == LISTS.keys() | SINGLETONS.keys() | LOOKUPS.keys()


@pytest.mark.integration
@pytest.mark.parametrize("method", LISTS)
def test_list_returns_only_own_rows(
    session: Session, mine: Tenant, other: Tenant, method: str
) -> None:
    for tenant in (mine, other):
        rows = getattr(queries_for(session, tenant), method)()

        assert len(rows) == len(LISTS[method](tenant))
        assert set(rows) == set(LISTS[method](tenant))


@pytest.mark.integration
@pytest.mark.parametrize("method", SINGLETONS)
def test_singleton_returns_own_row(
    session: Session, mine: Tenant, other: Tenant, method: str
) -> None:
    for tenant in (mine, other):
        assert getattr(queries_for(session, tenant), method)() is SINGLETONS[method](tenant)


@pytest.mark.integration
def test_missing_subscription_does_not_fall_back_to_another_organization(
    session: Session, mine: Tenant, other: Tenant
) -> None:
    session.delete(mine.subscription)
    session.flush()

    assert queries_for(session, mine).subscription() is None


@pytest.mark.integration
@pytest.mark.parametrize("method", LOOKUPS)
def test_lookup_hides_other_organizations_rows(
    session: Session, mine: Tenant, other: Tenant, method: str
) -> None:
    lookup = getattr(queries_for(session, mine), method)

    assert lookup(LOOKUPS[method](mine).id) is LOOKUPS[method](mine)
    assert lookup(LOOKUPS[method](other).id) is None


@pytest.mark.integration
@pytest.mark.parametrize("method", LISTS)
def test_owner_of_two_organizations_sees_one_at_a_time(
    session: Session, mine: Tenant, other: Tenant, method: str
) -> None:
    joint = Membership(org_id=other.org.id, user_id=mine.owner.id, role="owner")
    session.add(joint)
    session.flush()

    rows = getattr(queries_for(session, mine), method)()

    assert set(rows) == set(LISTS[method](mine))


@pytest.mark.integration
def test_only_an_owner_of_the_organization_gets_queries(
    session: Session, mine: Tenant, other: Tenant
) -> None:
    for user_id in (other.owner.id, mine.manager.id, uuid.uuid4()):
        with pytest.raises(NotAnOwnerError):
            OwnerQueries(session, user_id=user_id, org_id=mine.org.id)


@pytest.mark.integration
def test_deleted_feedback_is_hidden(session: Session, mine: Tenant) -> None:
    mine.feedback.deleted_at = datetime.now(UTC)
    session.flush()
    queries = queries_for(session, mine)

    assert queries.feedback() == []
    assert queries.feedback_item(mine.feedback.id) is None


@pytest.mark.integration
def test_manager_cannot_be_given_another_organizations_branch(
    session: Session, mine: Tenant, other: Tenant
) -> None:
    mine.memberships[1].branch_id = other.branch.id

    with pytest.raises(IntegrityError):
        session.flush()
