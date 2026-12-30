"""Transcribe every file in evals/audio in both modes, and print the results side by side.

uv run python -m ai.compare_modes

Uses Sarvam credits: two requests for each file.
"""

import sys
import time
from pathlib import Path
from typing import get_args

from ai.sarvam import (
    Mode,
    OutOfCreditsError,
    RateLimitedError,
    SarvamError,
    Transcription,
    transcribe,
)
from app.config import settings

AUDIO_FOLDER = Path(__file__).resolve().parents[3] / "evals" / "audio"
MAX_ATTEMPTS = 4


def transcribe_patiently(audio: bytes, filename: str, mode: Mode) -> Transcription:
    """Transcribe, waiting and trying again when the rate limit is reached."""
    for attempt in range(1, MAX_ATTEMPTS + 1):
        try:
            return transcribe(audio, filename, mode)
        except RateLimitedError as exc:
            if attempt == MAX_ATTEMPTS:
                raise
            seconds = exc.delay.total_seconds()
            print(f"  Rate limit reached, waiting {seconds:.0f} seconds", file=sys.stderr)
            time.sleep(seconds)
    raise AssertionError("unreachable")


def main(folder: Path = AUDIO_FOLDER) -> int:
    """Return the exit code: 1 if anything could not be transcribed."""
    # Windows may otherwise fail to print Indian scripts.
    for stream in (sys.stdout, sys.stderr):
        stream.reconfigure(encoding="utf-8")

    if not settings.sarvam_api_key:
        print("Set SARVAM_API_KEY in the environment or in apps/api/.env", file=sys.stderr)
        return 1
    files = []
    if folder.is_dir():
        files = sorted(p for p in folder.iterdir() if p.is_file() and not p.name.startswith("."))
    if not files:
        print(f"No audio files in {folder}", file=sys.stderr)
        return 1

    failures = 0
    for path in files:
        print(path.name)
        audio = path.read_bytes()
        for mode in get_args(Mode):
            try:
                result = transcribe_patiently(audio, path.name, mode)
            except OutOfCreditsError as exc:
                print(f"Stopped: {exc}", file=sys.stderr)
                return 1
            except SarvamError as exc:
                failures += 1
                print(f"  {mode:<10}  FAILED: {exc}")
            else:
                print(f"  {mode:<10}  [{result.language or 'unknown'}] {result.text}")
        print(flush=True)
    print(f"{len(files)} files, {failures} failed requests")
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
