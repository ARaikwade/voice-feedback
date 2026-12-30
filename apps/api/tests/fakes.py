"""Stand-ins for the services that the API and the worker use."""

from collections.abc import Collection, Iterable

from app.jobs import ClaimedJob
from app.storage import StorageError


class FakeStorage:
    """Keeps files in memory. Set `broken` to make every call fail."""

    def __init__(self) -> None:
        self.files: dict[str, tuple[bytes, str]] = {}
        self.broken = False

    def put(self, key: str, data: bytes, content_type: str) -> None:
        self._check()
        self.files[key] = (data, content_type)

    def get(self, key: str) -> bytes:
        self._check()
        if key not in self.files:
            raise StorageError(f"No such file: {key}")
        return self.files[key][0]

    def delete(self, key: str) -> None:
        self._check()
        self.files.pop(key, None)

    def _check(self) -> None:
        if self.broken:
            raise StorageError("The storage is down")


class FakeJobRunner:
    """Records the jobs it is given. Each run raises the next of `errors`, until none are left."""

    def __init__(self, types: Collection[str], errors: Iterable[Exception] = ()) -> None:
        self.types = types
        self.ran: list[ClaimedJob] = []
        self._errors = list(errors)

    def run(self, job: ClaimedJob) -> None:
        self.ran.append(job)
        if self._errors:
            raise self._errors.pop(0)
