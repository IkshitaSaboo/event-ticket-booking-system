from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.db.base import Base
from app.db.session import get_db
from app.main import app
from app.models.user import User
from app.core.security import hash_password, create_access_token
from app import models as _models


@pytest.fixture
def client():
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )

    TestingSessionLocal = sessionmaker(
        autocommit=False,
        autoflush=False,
        bind=engine,
    )

    Base.metadata.create_all(bind=engine)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def create_token(client, role="admin"):
    from app.db.session import get_db

    override = app.dependency_overrides[get_db]
    db_generator = override()
    db = next(db_generator)

    user = User(
        name="Test User",
        email=f"{role}@example.com",
        password_hash=hash_password("StrongPassword123!"),
        role=role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id)})
    db.close()
    return token


def event_payload():
    return {
        "event_code": "EVT001",
        "name": "Tech Conference",
        "venue": "Delhi",
        "category": "conference",
        "event_datetime": (
            datetime.now(timezone.utc) + timedelta(days=30)
        ).isoformat(),
        "ticket_price": "500.00",
        "available_seats": 100,
    }


def test_admin_can_create_event(client):
    token = create_token(client)

    response = client.post(
        "/api/events",
        json=event_payload(),
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    assert response.json()["event_code"] == "EVT001"


def test_normal_user_cannot_create_event(client):
    token = create_token(client, role="user")

    response = client.post(
        "/api/events",
        json=event_payload(),
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_unauthenticated_user_cannot_create_event(client):
    response = client.post(
        "/api/events",
        json=event_payload(),
    )

    assert response.status_code == 401


def test_duplicate_event_code_is_rejected(client):
    token = create_token(client)
    headers = {"Authorization": f"Bearer {token}"}

    first = client.post(
        "/api/events",
        json=event_payload(),
        headers=headers,
    )

    second = client.post(
        "/api/events",
        json=event_payload(),
        headers=headers,
    )

    assert first.status_code == 201
    assert second.status_code == 409


def test_authenticated_user_can_list_upcoming_events(client):
    token = create_token(client)

    client.post(
        "/api/events",
        json=event_payload(),
        headers={"Authorization": f"Bearer {token}"},
    )

    response = client.get(
        "/api/events",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1
    assert response.json()[0]["event_code"] == "EVT001"