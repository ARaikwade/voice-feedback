from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import RateLimit
from app.rate_limit import WINDOW, delete_expired_counts, ip_key


@pytest.mark.parametrize(
    ("host", "key"),
    [
        ("203.0.113.7", "ip:203.0.113.7"),
        ("::ffff:203.0.113.7", "ip:203.0.113.7"),  # how Node.js reports IPv4 addresses
        ("2001:db8:1:2:3:4:5:6", "ip:2001:db8:1:2::/64"),
        ("testclient", "ip:testclient"),
    ],
)
def test_ip_key(host: str, key: str) -> None:
    assert ip_key(host) == key


@pytest.mark.integration
def test_deletes_only_expired_counts(session: Session) -> None:
    now = datetime.now(UTC)
    session.add(RateLimit(key="old", window_start=now - WINDOW - timedelta(minutes=1), count=1))
    session.add(RateLimit(key="new", window_start=now, count=1))
    session.flush()

    delete_expired_counts(session)

    assert session.scalars(select(RateLimit.key)).all() == ["new"]
