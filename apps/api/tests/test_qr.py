import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db import get_session
from app.main import app
from app.models import Branch, Organization, QrCode

pytestmark = pytest.mark.integration


@pytest.fixture(params=["https://g.page/r/example/review", None])
def review_url(request: pytest.FixtureRequest, client: TestClient, session: Session) -> str | None:
    """The Google review link of the branch that has the QR code abc123."""
    org = Organization(name="Salon", owner_language="en", plan="trial")
    session.add(org)
    session.flush()
    branch = Branch(org_id=org.id, name="Baner", google_review_url=request.param)
    session.add(branch)
    session.flush()
    session.add_all(QrCode(short_code=code, branch_id=branch.id) for code in ("abc123", "other"))
    session.commit()
    app.dependency_overrides[get_session] = lambda: session
    return request.param


def scans(session: Session) -> dict[str, int]:
    return {code.short_code: code.scans for code in session.scalars(select(QrCode))}


def test_returns_the_branch_and_counts_the_scan(
    client: TestClient, session: Session, review_url: str | None
) -> None:
    for _ in range(2):
        response = client.get("/public/qr/abc123")

        assert response.status_code == 200
        assert response.json() == {
            "organization_name": "Salon",
            "branch_name": "Baner",
            "google_review_url": review_url,
        }
    session.rollback()  # drops the counts if the route did not commit them
    assert scans(session) == {"abc123": 2, "other": 0}


@pytest.mark.parametrize("code", ["nope", "ABC123", "a%00b"])
def test_unknown_code(
    client: TestClient, session: Session, review_url: str | None, code: str
) -> None:
    assert client.get(f"/public/qr/{code}").status_code == 404
    assert scans(session) == {"abc123": 0, "other": 0}
