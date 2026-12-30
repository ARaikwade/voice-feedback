import os
import uuid

import pytest

from app.storage import S3Storage, Storage, StorageError
from tests.fakes import FakeStorage


@pytest.fixture(params=["fake", "s3"])
def storage(request: pytest.FixtureRequest) -> Storage:
    if request.param == "fake":
        return FakeStorage()
    url = os.environ.get("TEST_S3_ENDPOINT_URL")
    if not url:
        pytest.skip("TEST_S3_ENDPOINT_URL is not set")
    return S3Storage(
        endpoint_url=url, bucket="feedback-audio", access_key_id="x", secret_access_key="x"
    )


def test_saves_reads_and_deletes(storage: Storage) -> None:
    key = f"test/{uuid.uuid4()}.webm"

    storage.put(key, b"audio", "audio/webm")
    assert storage.get(key) == b"audio"

    storage.delete(key)
    storage.delete(key)  # already gone, which is fine
    with pytest.raises(StorageError):
        storage.get(key)


def test_s3_reports_an_unreachable_service() -> None:
    storage = S3Storage(
        endpoint_url="http://127.0.0.1:1", bucket="b", access_key_id="x", secret_access_key="x"
    )

    with pytest.raises(StorageError):
        storage.put("key", b"audio", "audio/webm")
