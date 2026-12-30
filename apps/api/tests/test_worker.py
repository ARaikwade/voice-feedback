import threading
from collections.abc import Iterator
from datetime import timedelta

import pytest
from sqlalchemy import Engine, delete, func, select, update
from sqlalchemy.orm import Session, sessionmaker

from app import worker
from app.jobs import (
    LEASE,
    MAX_RETRIES,
    HandlerRunner,
    JobPostponed,
    claim_job,
    enqueue,
    fail_job,
    finish_job,
    retry_delay,
)
from app.models import Job
from app.worker import run_next_job, work
from tests.fakes import FakeJobRunner

pytestmark = pytest.mark.integration


@pytest.fixture
def sessions(test_engine: Engine) -> Iterator[sessionmaker[Session]]:
    """Sessions that commit, as workers must see each other's changes. Deletes all jobs after."""
    yield sessionmaker(test_engine, expire_on_commit=False)
    with Session(test_engine) as session:
        session.execute(delete(Job))
        session.commit()


def add_job(sessions: sessionmaker[Session], job_type: str = "transcribe") -> None:
    with sessions.begin() as session:
        enqueue(session, job_type, {"feedback_id": "1"})


def make_due(sessions: sessionmaker[Session]) -> None:
    with sessions.begin() as session:
        session.execute(update(Job).values(run_after=func.now()))


def only_job(sessions: sessionmaker[Session]) -> tuple[Job, timedelta]:
    """The job, and how long until it is due."""
    with sessions() as session:
        return session.execute(select(Job, Job.run_after - func.now())).one()


def test_runs_a_job_once(sessions: sessionmaker[Session]) -> None:
    add_job(sessions)
    runner = FakeJobRunner(["transcribe"])

    assert run_next_job(sessions, runner) is True
    assert run_next_job(sessions, runner) is False

    assert [(job.payload, job.attempt) for job in runner.ran] == [({"feedback_id": "1"}, 1)]
    job, _ = only_job(sessions)
    assert (job.status, job.attempts, job.last_error) == ("done", 1, None)


def test_retries_with_growing_delays_then_gives_up(sessions: sessionmaker[Session]) -> None:
    add_job(sessions)
    errors = [ValueError(f"bad\0 {number}") for number in range(1, MAX_RETRIES + 2)]
    runner = FakeJobRunner(["transcribe"], errors)

    for attempt, delay in enumerate([30, 120, 480], start=1):
        assert run_next_job(sessions, runner) is True
        job, due_in = only_job(sessions)
        assert (job.status, job.attempts) == ("queued", attempt)
        assert job.last_error == f"ValueError: bad {attempt}"
        assert due_in.total_seconds() == pytest.approx(delay, abs=5)
        assert run_next_job(sessions, runner) is False  # not due yet
        make_due(sessions)

    assert run_next_job(sessions, runner) is True
    make_due(sessions)
    assert run_next_job(sessions, runner) is False
    job, _ = only_job(sessions)
    assert (job.status, job.attempts, job.last_error) == ("failed", 4, "ValueError: bad 4")
    assert len(runner.ran) == 4


def test_succeeds_on_a_retry(sessions: sessionmaker[Session]) -> None:
    add_job(sessions)
    runner = FakeJobRunner(["transcribe"], [ValueError("bad")])

    run_next_job(sessions, runner)
    make_due(sessions)
    run_next_job(sessions, runner)

    job, _ = only_job(sessions)
    assert (job.status, job.attempts) == ("done", 2)


def test_postponing_does_not_use_up_retries(sessions: sessionmaker[Session]) -> None:
    add_job(sessions)
    times = MAX_RETRIES + 2
    errors = [JobPostponed("no credits", timedelta(minutes=30)) for _ in range(times)]
    runner = FakeJobRunner(["transcribe"], errors)

    for _ in range(times):
        assert run_next_job(sessions, runner) is True
        job, due_in = only_job(sessions)
        assert (job.status, job.attempts) == ("queued", 0)
        assert job.last_error == "JobPostponed: no credits"
        assert due_in.total_seconds() == pytest.approx(1800, abs=5)
        make_due(sessions)

    assert run_next_job(sessions, runner) is True
    assert only_job(sessions)[0].status == "done"


def test_leaves_jobs_it_cannot_run(sessions: sessionmaker[Session]) -> None:
    add_job(sessions)

    assert run_next_job(sessions, HandlerRunner({})) is False
    assert run_next_job(sessions, FakeJobRunner(["report"])) is False

    assert only_job(sessions)[0].status == "queued"


def test_skips_a_job_that_another_worker_is_claiming(sessions: sessionmaker[Session]) -> None:
    add_job(sessions)
    add_job(sessions)
    with sessions() as other_worker:
        locked = other_worker.scalars(select(Job).limit(1).with_for_update()).one()

        with sessions() as session:
            session.execute(select(func.set_config("lock_timeout", "2s", False)))
            claimed = claim_job(session, ["transcribe"])
            nothing = claim_job(session, ["transcribe"])

    assert claimed is not None
    assert claimed.id != locked.id
    assert nothing is None


def test_takes_over_from_a_dead_worker(sessions: sessionmaker[Session]) -> None:
    add_job(sessions)
    with sessions() as session:
        first = claim_job(session, ["transcribe"])
        assert claim_job(session, ["transcribe"]) is None
    assert first is not None
    assert only_job(sessions)[1].total_seconds() == pytest.approx(LEASE.total_seconds(), abs=5)
    make_due(sessions)

    with sessions() as session:
        second = claim_job(session, ["transcribe"])
        assert second is not None
        assert second.attempt == 2

        # The first worker was only slow. Its result must not replace the second one's.
        assert finish_job(session, first) is False
        assert fail_job(session, first, ValueError("late")) is False
        assert finish_job(session, second) is True

    assert only_job(sessions)[0].status == "done"


def test_gives_up_on_a_job_that_keeps_killing_workers(sessions: sessionmaker[Session]) -> None:
    add_job(sessions)
    for _ in range(MAX_RETRIES + 1):
        with sessions() as session:
            assert claim_job(session, ["transcribe"]) is not None
        make_due(sessions)

    with sessions() as session:
        assert claim_job(session, ["transcribe"]) is None

    job, _ = only_job(sessions)
    assert (job.status, job.last_error) == ("failed", "The worker stopped or took too long")


def test_works_until_stopped(
    sessions: sessionmaker[Session], monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(worker, "POLL_SECONDS", 0.01)
    ran = threading.Event()
    stop = threading.Event()
    runner = HandlerRunner({"transcribe": lambda payload: ran.set()})
    thread = threading.Thread(target=work, args=(sessions, runner, stop), daemon=True)
    thread.start()

    add_job(sessions)
    assert ran.wait(5)
    stop.set()
    thread.join(5)

    assert not thread.is_alive()
    assert only_job(sessions)[0].status == "done"


def test_retry_delay() -> None:
    assert [retry_delay(n).total_seconds() for n in (1, 2, 3)] == [30, 120, 480]
