"""Request counts in Postgres, so that every API process shares them."""

import ipaddress
from datetime import UTC, datetime, timedelta

from sqlalchemy import delete, func
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.orm import Session

from app.models import RateLimit

WINDOW = timedelta(minutes=10)


def seconds_until_allowed(session: Session, key: str, limit: int) -> int | None:
    """Count one request. Return None if it is within the limit, else how long to wait.

    Commits, because the row stays locked until then and would hold up other requests.
    """
    now = datetime.now(UTC)
    window_start = now - (now - datetime.min.replace(tzinfo=UTC)) % WINDOW
    count = session.scalar(
        insert(RateLimit)
        .values(key=key, window_start=window_start, count=1)
        .on_conflict_do_update(
            index_elements=[RateLimit.key, RateLimit.window_start],
            set_={"count": RateLimit.count + 1},
        )
        .returning(RateLimit.count)
    )
    session.commit()
    if count <= limit:
        return None
    return int((window_start + WINDOW - now).total_seconds()) + 1


def ip_key(host: str) -> str:
    """The rate limit key for an address.

    One IPv6 customer controls a whole /64 network, so that counts as one address.
    """
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        return f"ip:{host}"
    if isinstance(address, ipaddress.IPv6Address):
        if address.ipv4_mapped is None:
            return f"ip:{ipaddress.ip_network((address.packed[:8] + bytes(8), 64))}"
        address = address.ipv4_mapped
    return f"ip:{address}"


def delete_expired_counts(session: Session) -> None:
    session.execute(delete(RateLimit).where(RateLimit.window_start < func.now() - WINDOW))
    session.commit()
