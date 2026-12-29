"""Runs background jobs until stopped: uv run python -m app.worker

Any number of workers can run at once.
"""

import logging
import signal
import threading
import time
from collections.abc import Callable
from typing import Any

from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.db import SessionLocal
from app.jobs import HandlerRunner, JobRunner, claim_job, fail_job, finish_job
from app.rate_limit import WINDOW, delete_expired_counts

logger = logging.getLogger(__name__)

# The function that does each type of job, given the job's payload.
# TODO: add TRANSCRIBE once there is a speech-to-text provider. Those jobs wait until then.
HANDLERS: dict[str, Callable[[dict[str, Any]], None]] = {}

POLL_SECONDS = 2
DATABASE_RETRY_SECONDS = 10


def run_next_job(sessions: sessionmaker[Session], runner: JobRunner) -> bool:
    """Run one job, if any is due. Return False if none was."""
    with sessions() as session:
        job = claim_job(session, runner.types)
    if job is None:
        return False

    # No database connection is held while the job runs.
    try:
        runner.run(job)
    except Exception as exc:
        logger.exception("Job %s (%s) failed on attempt %d", job.id, job.type, job.attempt)
        with sessions() as session:
            recorded = fail_job(session, job, exc)
    else:
        with sessions() as session:
            recorded = finish_job(session, job)
    if not recorded:
        logger.warning("Job %s took too long and was given to another worker", job.id)
    return True


def work(sessions: sessionmaker[Session], runner: JobRunner, stop: threading.Event) -> None:
    """Run jobs until `stop` is set. Finishes the current job first."""
    next_cleanup = 0.0
    while not stop.is_set():
        try:
            if time.monotonic() >= next_cleanup:
                with sessions() as session:
                    delete_expired_counts(session)
                next_cleanup = time.monotonic() + WINDOW.total_seconds()
            if not run_next_job(sessions, runner):
                stop.wait(POLL_SECONDS)
        except SQLAlchemyError:
            logger.exception("Database error, trying again in %d seconds", DATABASE_RETRY_SECONDS)
            stop.wait(DATABASE_RETRY_SECONDS)


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
    stop = threading.Event()
    for signum in (signal.SIGINT, signal.SIGTERM):
        signal.signal(signum, lambda *_: stop.set())
    logger.info("Worker started. Job types: %s", ", ".join(HANDLERS) or "none yet")
    work(SessionLocal, HandlerRunner(HANDLERS), stop)
    logger.info("Worker stopped")


if __name__ == "__main__":
    main()
