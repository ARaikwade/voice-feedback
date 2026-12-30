"""Database tables. docs/data_model.md lists the columns."""

import uuid
from datetime import date, datetime
from decimal import Decimal
from typing import Any

from sqlalchemy import (
    ARRAY,
    BigInteger,
    CheckConstraint,
    ForeignKey,
    ForeignKeyConstraint,
    Index,
    Numeric,
    SmallInteger,
    Text,
    UniqueConstraint,
    func,
    text,
    true,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db import Base


class Organization(Base):
    __tablename__ = "organizations"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str]
    logo_url: Mapped[str | None]
    owner_language: Mapped[str]
    plan: Mapped[str]
    trial_ends_at: Mapped[datetime | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("email IS NOT NULL OR phone IS NOT NULL", name="has_contact"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    email: Mapped[str | None] = mapped_column(unique=True)
    phone: Mapped[str | None] = mapped_column(unique=True)
    name: Mapped[str]


class Branch(Base):
    __tablename__ = "branches"
    # Redundant with the primary key, but memberships needs it as a foreign key target.
    __table_args__ = (UniqueConstraint("org_id", "id"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    org_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id"))
    name: Mapped[str]
    address: Mapped[str | None]
    google_review_url: Mapped[str | None]
    alert_whatsapp: Mapped[str | None]


class Membership(Base):
    __tablename__ = "memberships"
    __table_args__ = (
        # Including org_id stops a manager being given another organization's branch.
        ForeignKeyConstraint(["org_id", "branch_id"], ["branches.org_id", "branches.id"]),
        CheckConstraint(
            "(role = 'owner' AND branch_id IS NULL)"
            " OR (role = 'manager' AND branch_id IS NOT NULL)",
            name="role_branch",
        ),
    )

    org_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id"), primary_key=True)
    user_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("users.id"), primary_key=True, index=True)
    role: Mapped[str]
    branch_id: Mapped[uuid.UUID | None]

    user: Mapped[User] = relationship(lazy="joined")


class Staff(Base):
    __tablename__ = "staff"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    branch_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("branches.id"), index=True)
    name: Mapped[str]
    role: Mapped[str | None]
    active: Mapped[bool] = mapped_column(server_default=true())


class QrCode(Base):
    __tablename__ = "qr_codes"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    short_code: Mapped[str] = mapped_column(unique=True)
    branch_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("branches.id"), index=True)
    staff_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("staff.id"), index=True)
    label: Mapped[str | None]
    scans: Mapped[int] = mapped_column(server_default=text("0"))


class Feedback(Base):
    __tablename__ = "feedback"
    __table_args__ = (
        CheckConstraint(
            "status IN ('received', 'transcribed', 'analyzed', 'failed', 'needs_review')",
            name="status",
        ),
        Index(None, "branch_id", "created_at"),
    )

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    qr_code_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("qr_codes.id"), index=True)
    branch_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("branches.id"))
    staff_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("staff.id"), index=True)
    rating: Mapped[int | None] = mapped_column(SmallInteger)
    audio_key: Mapped[str | None]
    duration_s: Mapped[float | None]
    language: Mapped[str | None]
    transcript: Mapped[str | None]
    english_translation: Mapped[str | None]
    owner_language_text: Mapped[str | None]
    summary: Mapped[str | None]
    sentiment: Mapped[str | None]
    sentiment_score: Mapped[float | None]
    topics: Mapped[list[str] | None] = mapped_column(ARRAY(Text))
    staff_mentioned: Mapped[list[str] | None] = mapped_column(ARRAY(Text))
    urgency: Mapped[str | None]
    urgency_reason: Mapped[str | None]
    suggested_action: Mapped[str | None]
    status: Mapped[str] = mapped_column(server_default="received")
    resolved_at: Mapped[datetime | None]
    resolved_by: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"))
    note: Mapped[str | None]
    consent_version: Mapped[str]
    customer_phone: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
    deleted_at: Mapped[datetime | None]


class Job(Base):
    __tablename__ = "jobs"
    __table_args__ = (Index(None, "status", "run_after"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    type: Mapped[str]
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB)
    status: Mapped[str]
    attempts: Mapped[int] = mapped_column(server_default=text("0"))
    run_after: Mapped[datetime] = mapped_column(server_default=func.now())
    last_error: Mapped[str | None]


class RateLimit(Base):
    """How many requests a key made in the window that began at `window_start`.

    `key` is "ip:" and an address, or "qr:" and a QR code's ID. The worker deletes old rows.
    """

    __tablename__ = "rate_limits"

    key: Mapped[str] = mapped_column(primary_key=True)
    window_start: Mapped[datetime] = mapped_column(primary_key=True, index=True)
    count: Mapped[int]


class WeeklyReport(Base):
    __tablename__ = "weekly_reports"
    __table_args__ = (UniqueConstraint("branch_id", "week_start"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    branch_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("branches.id"))
    week_start: Mapped[date]
    content: Mapped[str]
    sent_at: Mapped[datetime | None]


class Subscription(Base):
    """An organization's current subscription."""

    __tablename__ = "subscriptions"

    org_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id"), primary_key=True)
    razorpay_subscription_id: Mapped[str] = mapped_column(unique=True)
    plan: Mapped[str]
    status: Mapped[str]
    current_period_end: Mapped[datetime | None]


class Usage(Base):
    """Totals for one calendar month. `month` is its first day."""

    __tablename__ = "usage"
    __table_args__ = (CheckConstraint("EXTRACT(DAY FROM month) = 1", name="month_first_day"),)

    org_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id"), primary_key=True)
    month: Mapped[date] = mapped_column(primary_key=True)
    clips: Mapped[int] = mapped_column(server_default=text("0"))
    audio_seconds: Mapped[int] = mapped_column(BigInteger, server_default=text("0"))
    tokens_in: Mapped[int] = mapped_column(BigInteger, server_default=text("0"))
    tokens_out: Mapped[int] = mapped_column(BigInteger, server_default=text("0"))
    cost_inr: Mapped[Decimal] = mapped_column(Numeric(12, 4), server_default=text("0"))


class DemoRequest(Base):
    __tablename__ = "demo_requests"

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    name: Mapped[str]
    company: Mapped[str | None]
    email: Mapped[str | None]
    phone: Mapped[str | None]
    business_type: Mapped[str | None]
    message: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())


class AuditLog(Base):
    __tablename__ = "audit_log"
    __table_args__ = (Index(None, "org_id", "created_at"),)

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)
    org_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("organizations.id"))
    user_id: Mapped[uuid.UUID | None] = mapped_column(ForeignKey("users.id"), index=True)
    action: Mapped[str]
    target: Mapped[str | None]
    created_at: Mapped[datetime] = mapped_column(server_default=func.now())
