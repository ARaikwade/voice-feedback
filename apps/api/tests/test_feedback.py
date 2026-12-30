import re
from collections.abc import Iterator
from dataclasses import dataclass
from typing import Any
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import settings
from app.db import get_session
from app.main import app
from app.models import Branch, Feedback, Job, Organization, QrCode, Staff
from app.routes import feedback as feedback_route
from app.storage import get_storage
from tests.fakes import FakeStorage
from tests.recordings import recording

FORM = {"code": "abc123", "rating": "4", "ui_language": "hi", "consent_version": "v1"}


@dataclass
class Shop:
    org: Organization
    branch: Branch
    staff: Staff
    qr_code: QrCode


@pytest.fixture
def storage(client: TestClient) -> FakeStorage:
    storage = FakeStorage()
    app.dependency_overrides[get_storage] = lambda: storage
    return storage


@pytest.fixture
def shop(client: TestClient, session: Session, storage: FakeStorage) -> Iterator[Shop]:
    org = Organization(name="Salon", owner_language="en", plan="trial")
    session.add(org)
    session.flush()
    branch = Branch(org_id=org.id, name="Baner")
    session.add(branch)
    session.flush()
    staff = Staff(branch_id=branch.id, name="Sneha")
    session.add(staff)
    session.flush()
    qr_code = QrCode(short_code=FORM["code"], branch_id=branch.id, staff_id=staff.id)
    session.add(qr_code)
    session.commit()
    app.dependency_overrides[get_session] = lambda: session
    yield Shop(org, branch, staff, qr_code)


def send(
    client: TestClient, audio: bytes | None = None, content_type: str = "audio/webm", **form: Any
) -> Response:
    files = None if audio is None else {"audio": ("feedback", audio, content_type)}
    return client.post("/public/feedback", data=FORM | form, files=files)


@pytest.mark.integration
@pytest.mark.parametrize("extension", ["webm", "mp4"])
def test_saves_a_recording_and_queues_its_transcription(
    client: TestClient, session: Session, storage: FakeStorage, shop: Shop, extension: str
) -> None:
    audio = recording(3, extension)

    # The length the browser claims is ignored.
    response = send(client, audio, f"audio/{extension};codecs=x", duration_s="99")

    assert response.status_code == 202
    feedback = session.scalars(select(Feedback)).one()
    assert response.json() == {"id": str(feedback.id)}
    assert feedback.status == "received"
    assert (feedback.qr_code_id, feedback.branch_id, feedback.staff_id) == (
        shop.qr_code.id,
        shop.branch.id,
        shop.staff.id,
    )
    assert (feedback.rating, feedback.language, feedback.consent_version) == (4, "hi", "v1")
    assert feedback.duration_s == pytest.approx(3, abs=0.1)
    day = f"{feedback.created_at:%Y-%m-%d}"
    assert feedback.audio_key == f"{shop.org.id}/{shop.branch.id}/{day}/{feedback.id}.{extension}"
    assert storage.files == {feedback.audio_key: (audio, f"audio/{extension}")}
    job = session.scalars(select(Job)).one()
    assert (job.type, job.status, job.attempts) == ("transcribe", "queued", 0)
    assert job.payload == {"feedback_id": str(feedback.id)}


@pytest.mark.integration
@pytest.mark.parametrize(
    ("form", "transcript"), [({}, None), ({"text": "Good\r\nhaircut"}, "Good\nhaircut")]
)
def test_accepts_feedback_without_a_recording(
    client: TestClient, session: Session, storage: FakeStorage, shop: Shop, form: dict, transcript
) -> None:
    assert send(client, **form).status_code == 202

    feedback = session.scalars(select(Feedback)).one()
    assert (feedback.status, feedback.transcript) == ("received", transcript)
    assert feedback.audio_key is None
    assert session.scalars(select(Job)).all() == []
    assert storage.files == {}


@pytest.mark.integration
@pytest.mark.parametrize(
    ("status", "request_args"),
    [
        (404, {"code": "nope"}),
        (415, {"audio": b"x", "content_type": "image/png"}),
        (422, {"audio": b"", "content_type": "audio/webm"}),
        (422, {"audio": b"not audio"}),
        (422, {"audio": recording(30.1)}),
        (422, {"audio": recording(1), "text": "both"}),
        (422, {"rating": "6"}),
        (422, {"ui_language": "fr"}),
        (422, {"text": "a\0b"}),
    ],
)
def test_refuses_bad_requests(
    client: TestClient,
    session: Session,
    storage: FakeStorage,
    shop: Shop,
    status: int,
    request_args: dict,
) -> None:
    assert send(client, **request_args).status_code == status

    assert session.scalars(select(Feedback)).all() == []
    assert storage.files == {}


@pytest.mark.integration
def test_refuses_a_large_recording(
    client: TestClient, shop: Shop, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(feedback_route, "MAX_AUDIO_BYTES", 100)

    assert send(client, recording(1)).status_code == 413


@pytest.mark.parametrize(
    ("status", "headers"),
    [(413, {"content-length": str(feedback_route.MAX_BODY_BYTES + 1)}), (411, {})],
)
def test_refuses_a_body_of_large_or_unknown_size(
    client: TestClient, status: int, headers: dict[str, str]
) -> None:
    # An iterator is sent without a Content-Length.
    response = client.post("/public/feedback", content=iter([b"x"]), headers=headers)

    assert response.status_code == status


@pytest.mark.integration
def test_storage_failure_saves_nothing(
    client: TestClient, session: Session, storage: FakeStorage, shop: Shop
) -> None:
    storage.broken = True

    assert send(client, recording(1)).status_code == 503

    assert session.scalars(select(Feedback)).all() == []
    assert session.scalars(select(Job)).all() == []


@pytest.mark.integration
def test_database_failure_removes_the_recording(
    client: TestClient,
    storage: FakeStorage,
    shop: Shop,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setattr(feedback_route, "enqueue", Mock(side_effect=RuntimeError("no database")))

    with pytest.raises(RuntimeError, match="no database"):
        send(client, recording(1))

    assert storage.files == {}


@pytest.mark.integration
def test_limits_each_address(
    client: TestClient, shop: Shop, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "rate_limit_per_ip", 2)

    # Unknown codes count too, so that codes cannot be guessed quickly.
    assert send(client, code="nope").status_code == 404
    assert send(client).status_code == 202
    response = send(client)

    assert response.status_code == 429
    assert re.fullmatch(r"\d+", response.headers["retry-after"])
    assert 1 <= int(response.headers["retry-after"]) <= 601


@pytest.mark.integration
def test_limits_each_qr_code(
    client: TestClient, session: Session, shop: Shop, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setattr(settings, "rate_limit_per_qr_code", 1)
    session.add(QrCode(short_code="other", branch_id=shop.branch.id))
    session.commit()

    assert send(client, b"not audio").status_code == 422  # does not count
    assert send(client).status_code == 202
    assert send(client).status_code == 429
    assert send(client, code="other").status_code == 202
