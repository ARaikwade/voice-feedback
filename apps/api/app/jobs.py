"""Background jobs, kept in the jobs table.

A job's status goes from queued to running, then to done or failed. A job that raises
goes back to queued until it has no retries left. One that raises JobPostponed goes back
without using up a retry. While a job runs, run_after is when its
worker is presumed dead and another worker may take the job over.

A job can therefore run more than once. Handlers must give the same result when repeated.
"""

import uuid
from collections.abc import Callable, Collection, Mapping
from dataclasses import dataclass
from datetime import timedelta
from typing import Any, Protocol

from sqlalchemy import func, select, update
from sqlalchemy.orm import Session

from app.models import Job

TRANSCRIBE = "transcribe"
ANALYZE = "analyze"

MAX_RETRIES = 3
FIRST_RETRY_DELAY = timedelta(seconds=30)
# Longer than any job should take. A slower one would be started a second time.
LEASE = timedelta(minutes=10)
MAX_ERROR_LENGTH = 2000


class JobPostponed(Exception):
    """Raised by a job that cannot run for now, through no fault of its own."""

    def __init__(self, message: str, delay: timedelta) -> None:
        super().__init__(message)
        self.delay = delay


@dataclass(frozen=True)
class ClaimedJob:
    id: uuid.UUID
    type: str
    payload: dict[str, Any]
    attempt: int
    """1 for the first run."""


class JobRunner(Protocol):
    @property
    def types(self) -> Collection[str]:
        """The job types it can run. Others stay queued."""
        ...

    def run(self, job: ClaimedJob) -> None:
        """Do the work. Any exception counts as a failure."""
        ...


class HandlerRunner:
    """Runs each job with the function registered for its type."""

    def __init__(self, handlers: Mapping[str, Callable[[dict[str, Any]], None]]) -> None:
        self._handlers = handlers

    @property
    def types(self) -> Collection[str]:
        return self._handlers.keys()

    def run(self, job: ClaimedJob) -> None:
        self._handlers[job.type](job.payload)


def enqueue(session: Session, job_type: str, payload: dict[str, Any]) -> None:
    """Add a job without committing, so that it is saved together with the caller's changes."""
    session.add(Job(type=job_type, payload=payload, status="queued"))


def retry_delay(attempt: int) -> timedelta:
    """30 seconds after the first attempt, then 2 minutes, then 8."""
    return FIRST_RETRY_DELAY * 4 ** (attempt - 1)


def claim_job(session: Session, types: Collection[str]) -> ClaimedJob | None:
    """Mark the job that has waited longest as running, and commit.

    SKIP LOCKED makes workers that look at the same time take different jobs.
    """
    while True:
        job = session.scalars(
            select(Job)
            .where(
                Job.type.in_(types),
                Job.status.in_(["queued", "running"]),
                Job.run_after <= func.now(),
            )
            .order_by(Job.run_after)
            .limit(1)
            .with_for_update(skip_locked=True)
            .execution_options(populate_existing=True)
        ).one_or_none()
        if job is None:
            session.rollback()
            return None
        if job.status == "running":
            job.last_error = "The worker stopped or took too long"
            if job.attempts > MAX_RETRIES:
                job.status = "failed"
                session.commit()
                continue
        job.status = "running"
        job.attempts += 1
        job.run_after = func.now() + LEASE
        claimed = ClaimedJob(job.id, job.type, job.payload, job.attempts)
        session.commit()
        return claimed


def finish_job(session: Session, job: ClaimedJob) -> bool:
    """Mark a job as done, and commit. Return False if another worker has taken it over."""
    return _update_claimed(session, job, status="done")


def fail_job(session: Session, job: ClaimedJob, error: Exception) -> bool:
    """Record the error and schedule a retry if any are left, and commit.

    Return False if another worker has taken the job over.
    """
    message = _error_message(error)
    if job.attempt > MAX_RETRIES:
        return _update_claimed(session, job, status="failed", last_error=message)
    return _update_claimed(
        session,
        job,
        status="queued",
        last_error=message,
        run_after=func.now() + retry_delay(job.attempt),
    )


def postpone_job(session: Session, job: ClaimedJob, error: JobPostponed) -> bool:
    """Queue the job again after the error's delay, without using up a retry, and commit.

    Return False if another worker has taken the job over.
    """
    return _update_claimed(
        session,
        job,
        status="queued",
        attempts=job.attempt - 1,
        last_error=_error_message(error),
        run_after=func.now() + error.delay,
    )


def _error_message(error: Exception) -> str:
    # Postgres text cannot hold NUL characters.
    return f"{type(error).__name__}: {error}".replace("\0", "")[:MAX_ERROR_LENGTH]


def _update_claimed(session: Session, job: ClaimedJob, **values: Any) -> bool:
    # The attempt number changes when another worker takes the job over.
    result = session.execute(
        update(Job)
        .where(Job.id == job.id, Job.status == "running", Job.attempts == job.attempt)
        .values(**values)
        .execution_options(synchronize_session=False)
    )
    session.commit()
    return result.rowcount == 1
