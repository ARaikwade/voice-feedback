import uuid
from collections.abc import Sequence

from sqlalchemy import Select, select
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
    WeeklyReport,
)


class NotAnOwnerError(Exception):
    """The user does not own the organization."""


class OwnerQueries:
    """Everything an owner can read, limited to one organization they own.

    Routes for owners should read through this class, not query the models directly.
    tests/test_owner_queries.py fails if a public method has no scoping test.

    jobs, rate_limits and demo_requests are left out: they have no link to an organization.
    """

    def __init__(self, session: Session, *, user_id: uuid.UUID, org_id: uuid.UUID) -> None:
        membership = session.get(Membership, (org_id, user_id))
        if membership is None or membership.role != "owner":
            raise NotAnOwnerError
        self._session = session
        self._org_id = org_id

    def organization(self) -> Organization:
        return self._session.scalars(
            select(Organization).where(Organization.id == self._org_id)
        ).one()

    def memberships(self) -> Sequence[Membership]:
        return self._session.scalars(
            select(Membership).where(Membership.org_id == self._org_id)
        ).all()

    def branches(self) -> Sequence[Branch]:
        return self._session.scalars(self._branches().order_by(Branch.name)).all()

    def branch(self, branch_id: uuid.UUID) -> Branch | None:
        return self._session.scalars(self._branches().where(Branch.id == branch_id)).one_or_none()

    def staff(self) -> Sequence[Staff]:
        return self._session.scalars(self._in_org(Staff).order_by(Staff.name)).all()

    def staff_member(self, staff_id: uuid.UUID) -> Staff | None:
        return self._session.scalars(self._in_org(Staff).where(Staff.id == staff_id)).one_or_none()

    def qr_codes(self) -> Sequence[QrCode]:
        return self._session.scalars(self._in_org(QrCode).order_by(QrCode.short_code)).all()

    def qr_code(self, qr_code_id: uuid.UUID) -> QrCode | None:
        return self._session.scalars(
            self._in_org(QrCode).where(QrCode.id == qr_code_id)
        ).one_or_none()

    def feedback(self) -> Sequence[Feedback]:
        """All feedback that is not deleted, newest first."""
        return self._session.scalars(self._feedback().order_by(Feedback.created_at.desc())).all()

    def feedback_item(self, feedback_id: uuid.UUID) -> Feedback | None:
        return self._session.scalars(
            self._feedback().where(Feedback.id == feedback_id)
        ).one_or_none()

    def weekly_reports(self) -> Sequence[WeeklyReport]:
        return self._session.scalars(
            self._in_org(WeeklyReport).order_by(WeeklyReport.week_start.desc())
        ).all()

    def subscription(self) -> Subscription | None:
        return self._session.scalars(
            select(Subscription).where(Subscription.org_id == self._org_id)
        ).one_or_none()

    def usage(self) -> Sequence[Usage]:
        return self._session.scalars(
            select(Usage).where(Usage.org_id == self._org_id).order_by(Usage.month.desc())
        ).all()

    def audit_log(self) -> Sequence[AuditLog]:
        return self._session.scalars(
            select(AuditLog)
            .where(AuditLog.org_id == self._org_id)
            .order_by(AuditLog.created_at.desc())
        ).all()

    def _branches(self) -> Select[tuple[Branch]]:
        return select(Branch).where(Branch.org_id == self._org_id)

    def _in_org[T: (Staff, QrCode, Feedback, WeeklyReport)](
        self, model: type[T]
    ) -> Select[tuple[T]]:
        """Rows of a table that belongs to an organization through its branch."""
        return (
            select(model)
            .join(Branch, Branch.id == model.branch_id)
            .where(Branch.org_id == self._org_id)
        )

    def _feedback(self) -> Select[tuple[Feedback]]:
        return self._in_org(Feedback).where(Feedback.deleted_at.is_(None))
