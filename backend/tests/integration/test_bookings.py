from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.models.event import Event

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
def db_session():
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

    db = TestingSessionLocal()

    try:
        yield db
    finally:
        db.close()
        Base.metadata.drop_all(bind=engine)
        engine.dispose()


@pytest.fixture
def client(db_session):
    def override_get_db():
        yield db_session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()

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



def create_test_event(db, seats=10, event_date=None):
    event = Event(
        event_code="BOOK001",
        name="Booking Test Concert",
        venue="Delhi",
        category="concert",
        event_datetime=event_date or (
            datetime.now(timezone.utc) + timedelta(days=30)
        ),
        ticket_price=Decimal("500.00"),
        available_seats=seats,
    )
    db.add(event)
    db.commit()
    db.refresh(event)
    return event


def test_user_can_book_tickets(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    assert response.json()["tickets"] == 2
    assert Decimal(str(response.json()["total_price"])) == Decimal("1000.00")


def test_booking_reduces_available_seats(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session, seats=10)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 201
    db_session.refresh(event)
    assert event.available_seats == 7


def test_user_cannot_book_more_than_available_seats(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session, seats=2)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400
    db_session.refresh(event)
    assert event.available_seats == 2


def test_user_cannot_book_zero_tickets(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session)

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 0},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 422


def test_user_cannot_book_past_event(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(
        db_session,
        event_date=datetime.now(timezone.utc) - timedelta(days=1),
    )

    response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 1},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 400


def test_user_can_view_own_bookings(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session)

    booking_response = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert booking_response.status_code == 201

    response = client.get(
        "/api/bookings/me",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert len(response.json()) == 1

def test_user_can_cancel_own_booking(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session, seats=10)

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {token}"},
    ).json()

    response = client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "cancelled"


def test_cancellation_restores_available_seats(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session, seats=10)

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 3},
        headers={"Authorization": f"Bearer {token}"},
    ).json()

    client.post(
        f"/api/bookings/{booking['id']}/cancel",
        headers={"Authorization": f"Bearer {token}"},
    )

    db_session.refresh(event)
    assert event.available_seats == 10


def test_admin_can_add_event_seats(client, db_session):
    token = create_token(client, role="admin")
    event = create_test_event(db_session, seats=10)

    response = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 5},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 200
    assert response.json()["available_seats"] == 15


def test_normal_user_cannot_add_event_seats(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session, seats=10)

    response = client.post(
        f"/api/events/{event.id}/add-seats",
        json={"seats": 5},
        headers={"Authorization": f"Bearer {token}"},
    )

    assert response.status_code == 403


def test_booking_price_is_preserved(client, db_session):
    token = create_token(client, role="user")
    event = create_test_event(db_session)

    booking = client.post(
        f"/api/events/{event.id}/book",
        json={"tickets": 2},
        headers={"Authorization": f"Bearer {token}"},
    ).json()

    event.ticket_price = Decimal("800.00")
    db_session.commit()

    assert Decimal(str(booking["total_price"])) == Decimal("1000.00")
    assert Decimal(str(booking["unit_price_at_booking"])) == Decimal("500.00")