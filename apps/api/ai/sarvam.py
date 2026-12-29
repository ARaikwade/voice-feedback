"""Speech-to-text with Sarvam, and the job that transcribes a customer's recording."""

import uuid
from dataclasses import dataclass
from datetime import timedelta
from functools import lru_cache
from pathlib import PurePath
from typing import Any, Literal

import httpx
from sarvamai import SarvamAI
from sarvamai.core.api_error import ApiError

from app.config import settings
from app.db import SessionLocal
from app.jobs import ANALYZE, JobPostponed, enqueue
from app.models import Feedback
from app.storage import get_storage

MODEL = "saaras:v4"
Mode = Literal["transcribe", "codemix"]

TIMEOUT_SECONDS = 60
OUT_OF_CREDITS_DELAY = timedelta(minutes=30)
RATE_LIMIT_DELAY = timedelta(minutes=1)

# Sarvam sends some spending limits as 429, but waiting does not clear them.
OUT_OF_CREDITS_CODES = {"insufficient_quota_error", "seat_budget_exhausted_error"}

# Set here because Python's own guess for .webm is video, and differs between computers.
CONTENT_TYPES = {
    ".aac": "audio/aac",
    ".flac": "audio/flac",
    ".m4a": "audio/mp4",
    ".mp3": "audio/mpeg",
    ".mp4": "audio/mp4",
    ".ogg": "audio/ogg",
    ".opus": "audio/ogg",
    ".wav": "audio/wav",
    ".webm": "audio/webm",
}


class SarvamError(Exception):
    """Sarvam refused a request or could not be reached."""


class OutOfCreditsError(SarvamError, JobPostponed):
    """Nothing can be transcribed until someone adds credits."""


class RateLimitedError(SarvamError, JobPostponed):
    """Too many requests for now. Try again after `delay`."""


@dataclass(frozen=True)
class Transcription:
    text: str
    language: str | None
    """Such as "hi-IN". None if Sarvam could not tell."""


@lru_cache
def get_client() -> SarvamAI:
    if not settings.sarvam_api_key:
        raise SarvamError("SARVAM_API_KEY is not set")
    return SarvamAI(api_subscription_key=settings.sarvam_api_key, timeout=TIMEOUT_SECONDS)


def transcribe(audio: bytes, filename: str, mode: Mode = "transcribe") -> Transcription:
    """Transcribe a recording of up to 30 seconds. The file name's extension gives its type."""
    content_type = CONTENT_TYPES.get(PurePath(filename).suffix.lower(), "application/octet-stream")
    client = get_client()
    try:
        response = client.speech_to_text.transcribe(
            file=(filename, audio, content_type),
            model=MODEL,
            mode=mode,
            language_code="unknown",
            # The SDK's own retries (seen in 0.1.52) leave out the model, mode and language.
            request_options={"max_retries": 0},
        )
    except ApiError as exc:
        raise _explain(exc) from exc
    except httpx.HTTPError as exc:
        raise SarvamError(f"Could not reach Sarvam: {type(exc).__name__}: {exc}") from exc
    return Transcription(response.transcript, response.language_code)


def _explain(exc: ApiError) -> SarvamError:
    error = exc.body.get("error") if isinstance(exc.body, dict) else None
    if not isinstance(error, dict):
        error = {"message": exc.body}
    code = error.get("code")
    details = f"{exc.status_code} {code or 'error'}: {error.get('message')}"

    if exc.status_code == 402 or code in OUT_OF_CREDITS_CODES:
        return OutOfCreditsError(
            f"Sarvam is out of credits or over its budget. Top up in its dashboard. ({details})",
            OUT_OF_CREDITS_DELAY,
        )
    if exc.status_code == 429:
        retry_after = (exc.headers or {}).get("retry-after", "")
        delay = timedelta(seconds=int(retry_after)) if retry_after.isdecimal() else RATE_LIMIT_DELAY
        return RateLimitedError(f"Sarvam's rate limit was reached. ({details})", delay)
    return SarvamError(f"Sarvam refused the request. ({details})")


def transcribe_feedback(payload: dict[str, Any]) -> None:
    """Job handler: save a recording's transcript and language, then queue its analysis.

    Does nothing if that is already done, or if the feedback was deleted.
    """
    feedback_id = uuid.UUID(payload["feedback_id"])
    with SessionLocal() as session:
        feedback = session.get(Feedback, feedback_id)
    if not _needs_transcript(feedback):
        return

    # No database connection is held during these slow calls.
    audio = get_storage().get(feedback.audio_key)
    result = transcribe(audio, PurePath(feedback.audio_key).name)

    with SessionLocal.begin() as session:
        # Locked and checked again, in case another worker ran this job meanwhile.
        feedback = session.get(Feedback, feedback_id, with_for_update=True)
        if not _needs_transcript(feedback):
            return
        feedback.transcript = result.text
        if result.language:
            # The column holds codes like "hi". Until now, that of the page's language.
            feedback.language = result.language.split("-")[0]
        feedback.status = "transcribed"
        enqueue(session, ANALYZE, {"feedback_id": str(feedback_id)})


def _needs_transcript(feedback: Feedback | None) -> bool:
    return (
        feedback is not None
        and feedback.deleted_at is None
        and feedback.audio_key is not None
        and feedback.status == "received"
    )
