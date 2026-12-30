import pytest

from app.audio import InvalidAudioError, audio_duration
from tests.recordings import recording


@pytest.mark.parametrize("extension", ["webm", "mp4"])
@pytest.mark.parametrize("seconds", [1, 25, 31])
def test_measures_the_length(extension: str, seconds: int) -> None:
    assert audio_duration(recording(seconds, extension), extension) == pytest.approx(
        seconds, abs=0.1
    )


@pytest.mark.parametrize(
    "data",
    [b"", b"not audio", b"#EXTM3U\nhttp://localhost/secret", recording(1, "mp4")],
    ids=["empty", "text", "playlist", "other format"],
)
def test_refuses_anything_else(data: bytes) -> None:
    with pytest.raises(InvalidAudioError):
        audio_duration(data, "webm")
