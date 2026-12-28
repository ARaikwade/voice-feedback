import os
from unittest.mock import Mock

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, select
from sqlalchemy.orm import Session

from app.db import Base, get_session
from app.main import app
from app.models.demo_request import DemoRequest

VALID = {
    "name": "Asha Rao",
    "business_name": "Asha Salon",
    "business_type": "salon",
    "phone": "98765 43210",
}


@pytest.fixture
def session() -> Mock:
    mock = Mock(spec=Session)
    app.dependency_overrides[get_session] = lambda: mock
    return mock


def test_saves_a_demo_request(client: TestClient, session: Mock) -> None:
    response = client.post("/demo-requests", json=VALID | {"name": "  Asha Rao "})

    assert response.status_code == 201
    saved = session.add.call_args.args[0]
    assert saved.name == "Asha Rao"
    assert saved.phone == "+919876543210"
    session.commit.assert_called_once()


@pytest.mark.parametrize(
    "phone", ["9876543210", "+91 98765-43210", "919876543210", "098765 43210", "(+91) 9876543210"]
)
def test_normalizes_phone(client: TestClient, session: Mock, phone: str) -> None:
    assert client.post("/demo-requests", json=VALID | {"phone": phone}).status_code == 201
    assert session.add.call_args.args[0].phone == "+919876543210"


def test_keeps_a_number_that_itself_starts_with_91(client: TestClient, session: Mock) -> None:
    client.post("/demo-requests", json=VALID | {"phone": "9198765432"})

    assert session.add.call_args.args[0].phone == "+919198765432"


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("name", "   "),
        ("business_name", ""),
        ("business_type", "bank"),
        ("phone", "12345"),
        ("phone", "1234567890"),
        ("message", "x" * 1001),
    ],
)
def test_rejects_invalid_fields(client: TestClient, session: Mock, field: str, value: str) -> None:
    response = client.post("/demo-requests", json=VALID | {field: value})

    assert response.status_code == 422
    # The web app uses this location to show the error next to the field.
    assert response.json()["detail"][0]["loc"] == ["body", field]
    session.add.assert_not_called()


@pytest.mark.integration
def test_saves_to_real_postgres(client: TestClient) -> None:
    engine = create_engine(os.environ["TEST_DATABASE_URL"])
    try:
        # The outer transaction is rolled back, so the test leaves no table or rows behind.
        with engine.connect() as connection, connection.begin() as transaction:
            Base.metadata.create_all(connection)
            with Session(connection, join_transaction_mode="create_savepoint") as session:
                app.dependency_overrides[get_session] = lambda: session
                assert client.post("/demo-requests", json=VALID).status_code == 201
                saved = session.scalars(select(DemoRequest)).all()[-1]
                assert saved.phone == "+919876543210"
                assert saved.created_at is not None
            transaction.rollback()
    finally:
        engine.dispose()
