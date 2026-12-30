import re
from typing import Annotated, Literal

from fastapi import APIRouter, Depends
from pydantic import AfterValidator, BaseModel, ConfigDict, Field
from sqlalchemy.orm import Session

from app.db import get_session
from app.models import DemoRequest

router = APIRouter(prefix="/demo-requests", tags=["demo requests"])


def normalize_indian_mobile(value: str) -> str:
    """Accept the usual ways of writing an Indian mobile number and return +91XXXXXXXXXX."""
    match = re.fullmatch(r"(?:\+?91|0)?([6-9][0-9]{9})", re.sub(r"[\s().-]", "", value))
    if match is None:
        raise ValueError("must be a 10-digit Indian mobile number")
    return f"+91{match[1]}"


class DemoRequestIn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)

    name: str = Field(min_length=1, max_length=100)
    business_name: str = Field(min_length=1, max_length=150)
    business_type: Literal["salon", "clinic", "restaurant", "other"]
    phone: Annotated[str, Field(max_length=30), AfterValidator(normalize_indian_mobile)]
    message: str | None = Field(default=None, max_length=1000)


@router.post("", status_code=201)
def create_demo_request(
    data: DemoRequestIn, session: Annotated[Session, Depends(get_session)]
) -> dict[str, str]:
    session.add(
        DemoRequest(
            name=data.name,
            company=data.business_name,
            business_type=data.business_type,
            phone=data.phone,
            message=data.message,
        )
    )
    session.commit()
    return {"status": "received"}
