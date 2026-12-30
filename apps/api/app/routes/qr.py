from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.db import get_session
from app.models import Branch, Organization, QrCode

router = APIRouter(prefix="/public", tags=["public"])


@router.get("/qr/{code}")
def get_qr_code(
    code: str, session: Annotated[Session, Depends(get_session)]
) -> dict[str, str | None]:
    """What the feedback page shows about a QR code's branch. Counts as a scan."""
    # Postgres text cannot hold NUL characters, so no code contains one.
    branch_id = None
    if "\0" not in code:
        branch_id = session.scalar(
            update(QrCode)
            .where(QrCode.short_code == code)
            .values(scans=QrCode.scans + 1)
            .returning(QrCode.branch_id)
        )
    if branch_id is None:
        raise HTTPException(status_code=404, detail="Unknown QR code")
    organization_name, branch_name, google_review_url = session.execute(
        select(Organization.name, Branch.name, Branch.google_review_url)
        .join(Branch, Branch.org_id == Organization.id)
        .where(Branch.id == branch_id)
    ).one()
    session.commit()
    return {
        "organization_name": organization_name,
        "branch_name": branch_name,
        "google_review_url": google_review_url,
    }
