from collections.abc import Callable, Iterator
from datetime import UTC, datetime, timedelta
from pathlib import Path

import httpx
import pytest
from sarvamai import SarvamAI
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from ai import compare_modes, sarvam
from ai.sarvam import (
    OutOfCreditsError,
    RateLimitedError,
    SarvamError,
    Transcription,
    transcribe,
    transcribe_feedback,
)
from app.config import settings
from app.models import Branch, Feedback, Job, Organization, QrCode
from tests.fakes import FakeStorage

SUCCESS = {"request_id": "1", "transcript": "बहुत अच्छा", "language_code": "hi-IN"}


class FakeSarvam:
    """Answers the real SDK's HTTP requests."""

    def __init__(self) -> None:
        self.requests: list[bytes] = []
        self.answer: Callable[[], httpx.Response] = lambda: httpx.Response(200, json=SUCCESS)

    def fail(self, status: int, code: str, headers: dict[str, str] | None = None) -> None:
        body = {"error": {"code": code, "message": "No."}}
        self.answer = lambda: httpx.Response(status, json=body, headers=headers)

    def handle(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request.read())
        return self.answer()


@pytest.fixture
def api(monkeypatch: pytest.MonkeyPatch) -> FakeSarvam:
    fake = FakeSarvam()
    client = SarvamAI(
        api_subscription_key="key",
        httpx_client=httpx.Client(transport=httpx.MockTransport(fake.handle)),
    )
    monkeypatch.setattr(sarvam, "get_client", lambda: client)
    return fake


@pytest.mark.parametrize("mode", ["transcribe", "codemix"])
def test_sends_the_recording_and_options(api: FakeSarvam, mode: sarvam.Mode) -> None:
    assert transcribe(b"sound", "a.webm", mode) == Transcription("बहुत अच्छा", "hi-IN")

    [body] = api.requests
    for name, value in {"model": "saaras:v4", "mode": mode, "language_code": "unknown"}.items():
        assert f'name="{name}"\r\n\r\n{value}\r\n'.encode() in body
    assert b'filename="a.webm"\r\nContent-Type: audio/webm\r\n\r\nsound\r\n' in body


@pytest.mark.parametrize(
    ("status", "code"),
    [
        (402, "insufficient_quota_error"),
        (429, "insufficient_quota_error"),
        (429, "seat_budget_exhausted_error"),
    ],
)
def test_out_of_credits(api: FakeSarvam, status: int, code: str) -> None:
    api.fail(status, code)
    with pytest.raises(OutOfCreditsError, match=f"out of credits.*{status} {code}: No"):
        transcribe(b"sound", "a.webm")
    assert len(api.requests) == 1


@pytest.mark.parametrize(("headers", "seconds"), [({"Retry-After": "7"}, 7), ({}, 60)])
def test_rate_limit(api: FakeSarvam, headers: dict[str, str], seconds: int) -> None:
    api.fail(429, "rate_limit_exceeded_error", headers)
    with pytest.raises(RateLimitedError, match="rate limit") as caught:
        transcribe(b"sound", "a.webm")
    assert caught.value.delay == timedelta(seconds=seconds)
    assert len(api.requests) == 1  # the SDK's own retries are off


def test_other_errors(api: FakeSarvam) -> None:
    api.fail(403, "invalid_api_key_error")
    with pytest.raises(SarvamError, match="403 invalid_api_key_error: No"):
        transcribe(b"sound", "a.webm")

    api.answer = lambda: httpx.Response(502, text="<html>Bad gateway</html>")
    with pytest.raises(SarvamError, match="502 error: <html>"):
        transcribe(b"sound", "a.webm")

    def time_out() -> httpx.Response:
        raise httpx.ReadTimeout("too slow")

    api.answer = time_out
    with pytest.raises(SarvamError, match="Could not reach Sarvam: ReadTimeout"):
        transcribe(b"sound", "a.webm")


@pytest.fixture
def feedback(session: Session, monkeypatch: pytest.MonkeyPatch) -> Iterator[Feedback]:
    """Feedback with a stored recording, waiting to be transcribed."""
    org = Organization(name="Salon", owner_language="en", plan="trial")
    session.add(org)
    session.flush()
    branch = Branch(org_id=org.id, name="Baner")
    session.add(branch)
    session.flush()
    qr_code = QrCode(short_code="abc123", branch_id=branch.id)
    session.add(qr_code)
    session.flush()
    feedback = Feedback(
        qr_code_id=qr_code.id,
        branch_id=branch.id,
        language="en",
        audio_key="org/a.webm",
        consent_version="v1",
    )
    session.add(feedback)
    session.commit()

    storage = FakeStorage()
    storage.put("org/a.webm", b"sound", "audio/webm")
    monkeypatch.setattr(sarvam, "get_storage", lambda: storage)
    monkeypatch.setattr(
        sarvam,
        "SessionLocal",
        sessionmaker(
            session.connection(), join_transaction_mode="create_savepoint", expire_on_commit=False
        ),
    )
    yield feedback


@pytest.mark.integration
def test_saves_the_transcript_and_queues_one_analysis(
    api: FakeSarvam, session: Session, feedback: Feedback
) -> None:
    payload = {"feedback_id": str(feedback.id)}
    transcribe_feedback(payload)
    transcribe_feedback(payload)  # jobs may run twice

    session.refresh(feedback)
    assert (feedback.status, feedback.transcript, feedback.language) == (
        "transcribed",
        "बहुत अच्छा",
        "hi",
    )
    [job] = session.scalars(select(Job)).all()
    assert (job.type, job.status, job.payload) == ("analyze", "queued", payload)
    assert len(api.requests) == 1


@pytest.mark.integration
def test_keeps_the_page_language_if_none_is_detected(
    api: FakeSarvam, session: Session, feedback: Feedback
) -> None:
    api.answer = lambda: httpx.Response(200, json={"transcript": "", "language_code": None})
    transcribe_feedback({"feedback_id": str(feedback.id)})

    session.refresh(feedback)
    assert (feedback.status, feedback.transcript, feedback.language) == ("transcribed", "", "en")


@pytest.mark.integration
def test_changes_nothing_when_out_of_credits(
    api: FakeSarvam, session: Session, feedback: Feedback
) -> None:
    api.fail(402, "insufficient_quota_error")
    with pytest.raises(OutOfCreditsError):
        transcribe_feedback({"feedback_id": str(feedback.id)})

    session.refresh(feedback)
    assert (feedback.status, feedback.transcript) == ("received", None)
    assert session.scalars(select(Job)).all() == []


@pytest.mark.integration
def test_does_not_send_deleted_feedback(
    api: FakeSarvam, session: Session, feedback: Feedback
) -> None:
    feedback.deleted_at = datetime.now(UTC)
    session.commit()
    transcribe_feedback({"feedback_id": str(feedback.id)})
    assert api.requests == []


@pytest.fixture
def folder(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(settings, "sarvam_api_key", "key")
    for name in ("b.webm", "a.wav", ".gitkeep"):
        (tmp_path / name).write_bytes(b"sound")
    return tmp_path


def test_compares_modes(api: FakeSarvam, folder: Path, capfdbinary) -> None:
    assert compare_modes.main(folder) == 0
    output = capfdbinary.readouterr().out.decode()
    assert output.index("a.wav") < output.index("b.webm")
    assert output.count("transcribe  [hi-IN] बहुत अच्छा") == 2
    assert output.count("codemix     [hi-IN] बहुत अच्छा") == 2
    assert len(api.requests) == 4


def test_comparison_waits_for_the_rate_limit(
    api: FakeSarvam, folder: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    api.fail(429, "rate_limit_exceeded_error", {"Retry-After": "7"})
    waits = []

    def sleep(seconds: float) -> None:
        waits.append(seconds)
        api.answer = lambda: httpx.Response(200, json=SUCCESS)

    monkeypatch.setattr(compare_modes.time, "sleep", sleep)
    assert compare_modes.main(folder) == 0
    assert waits == [7]


def test_comparison_stops_when_out_of_credits(api: FakeSarvam, folder: Path) -> None:
    api.fail(402, "insufficient_quota_error")
    assert compare_modes.main(folder) == 1
    assert len(api.requests) == 1
