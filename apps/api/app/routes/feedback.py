import logging
import uuid
from collections.abc import Callable, Coroutine
from datetime import UTC, datetime
from typing import Annotated, Any, Literal

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, Response, UploadFile
from fastapi.routing import APIRoute
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.audio import AUDIO_TYPES, InvalidAudioError, audio_duration
from app.config import settings
from app.db import get_session
from app.jobs import TRANSCRIBE, enqueue
from app.models import Branch, Feedback, QrCode
from app.rate_limit import ip_key, seconds_until_allowed
from app.storage import Storage, StorageError, get_storage

logger = logging.getLogger(__name__)

# A 25-second recording, the longest that the web page makes, is about 200 KB.
MAX_AUDIO_BYTES = 5 * 1024 * 1024
MAX_BODY_BYTES = MAX_AUDIO_BYTES + 64 * 1024
MAX_AUDIO_SECONDS = 30

# Postgres text cannot hold NUL characters.
NO_NUL = r"^[^\x00]*$"


class LimitedBodyRoute(APIRoute):
    """Refuses a large body before reading it. FastAPI reads forms before calling the route."""

    def get_route_handler(self) -> Callable[[Request], Coroutine[Any, Any, Response]]:
        handler = super().get_route_handler()

        async def limited(request: Request) -> Response:
            length = request.headers.get("content-length", "")
            if not length.isdecimal():
                raise HTTPException(status_code=411, detail="Content-Length is required")
            if int(length) > MAX_BODY_BYTES:
                raise HTTPException(status_code=413, detail="The request is too large")
            return await handler(request)

        return limited


router = APIRouter(prefix="/public", tags=["public"], route_class=LimitedBodyRoute)


@router.post("/feedback", status_code=202)
def submit_feedback(
    request: Request,
    session: Annotated[Session, Depends(get_session)],
    storage: Annotated[Storage, Depends(get_storage)],
    code: Annotated[str, Form(max_length=64, pattern=NO_NUL)],
    rating: Annotated[int, Form(ge=1, le=5)],
    ui_language: Annotated[Literal["en", "kn", "hi", "ta", "te"], Form()],
    consent_version: Annotated[str, Form(pattern=r"^v\d{1,4}$")],
    audio: Annotated[UploadFile | None, File()] = None,
    # The page allows 1000 characters, but browsers send each line break as two.
    text: Annotated[str | None, Form(max_length=2000, pattern=NO_NUL)] = None,
) -> dict[str, uuid.UUID]:
    """Accept a customer's rating, with a recording, a typed message or neither."""
    # Counted first, so that guessing codes or sending bad files uses up the sender's limit.
    host = request.client.host if request.client else "unknown"
    check_rate_limit(session, ip_key(host), settings.rate_limit_per_ip)

    row = session.execute(
        select(QrCode, Branch.org_id)
        .join(Branch, Branch.id == QrCode.branch_id)
        .where(QrCode.short_code == code)
    ).one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Unknown QR code")
    qr_code, org_id = row

    if audio and text:
        raise HTTPException(status_code=422, detail="Send a recording or text, not both")
    clip = read_audio(audio) if audio else None

    # Counted last, so that bad requests do not use up the branch's limit.
    check_rate_limit(session, f"qr:{qr_code.id}", settings.rate_limit_per_qr_code)

    now = datetime.now(UTC)
    feedback = Feedback(
        id=uuid.uuid4(),
        qr_code_id=qr_code.id,
        branch_id=qr_code.branch_id,
        staff_id=qr_code.staff_id,
        rating=rating,
        language=ui_language,
        transcript=text.replace("\r\n", "\n") if text else None,
        status="received",
        consent_version=consent_version,
        created_at=now,
    )
    if clip is None:
        session.add(feedback)
        session.commit()
        return {"id": feedback.id}

    data, content_type, duration = clip
    extension = AUDIO_TYPES[content_type]
    key = f"{org_id}/{qr_code.branch_id}/{now:%Y-%m-%d}/{feedback.id}.{extension}"
    feedback.audio_key = key
    feedback.duration_s = duration
    # Uploaded before the rows are saved, so that a job never points to a missing file.
    try:
        storage.put(key, data, content_type)
    except StorageError as exc:
        logger.exception("Could not store a recording")
        raise HTTPException(status_code=503, detail="Could not store the recording") from exc
    try:
        session.add(feedback)
        enqueue(session, TRANSCRIBE, {"feedback_id": str(feedback.id)})
        session.commit()
    except Exception:
        try:
            storage.delete(key)
        except StorageError:
            logger.exception("Left a recording behind without feedback: %s", key)
        raise
    return {"id": feedback.id}


def check_rate_limit(session: Session, key: str, limit: int) -> None:
    wait = seconds_until_allowed(session, key, limit)
    if wait is not None:
        raise HTTPException(
            status_code=429, detail="Too many requests", headers={"Retry-After": str(wait)}
        )


def read_audio(audio: UploadFile) -> tuple[bytes, str, float]:
    """The recording's data, content type and length in seconds, if it is acceptable."""
    content_type = (audio.content_type or "").split(";")[0].strip().lower()
    if content_type not in AUDIO_TYPES:
        raise HTTPException(status_code=415, detail="The recording must be WebM or MP4 audio")
    data = audio.file.read(MAX_AUDIO_BYTES + 1)
    if len(data) > MAX_AUDIO_BYTES:
        raise HTTPException(status_code=413, detail="The recording is too large")
    try:
        duration = audio_duration(data, AUDIO_TYPES[content_type])
    except InvalidAudioError as exc:
        raise HTTPException(status_code=422, detail="The recording cannot be read") from exc
    if duration >= MAX_AUDIO_SECONDS:
        raise HTTPException(
            status_code=422, detail=f"The recording must be under {MAX_AUDIO_SECONDS} seconds"
        )
    return data, content_type, duration
