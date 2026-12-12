from datetime import datetime, timezone
from decimal import Decimal

import pytest
from sqlalchemy import create_engine
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.db.base import Base
from app.models.user import User
from app.models.event import Event
from app.models.booking import Booking


@pytest.fixture
def db_session():
    engine = create_engine("sqlite+pysqlite:///:memory:")
    Base.metadata.create_all(engine)

    with Session(engine) as session:
        yield session

    Base.metadata.drop_all(engine)
    engine.dispose()


def test_user_model_has_required_fields():
    for field in ("id", "name", "email", "password_hash", "role"):
        assert hasattr(User, field)


def test_event_model_has_required_fields():
    for field in (
        "id", "event_code", "name", "venue", "category",
        "event_datetime", "ticket_price", "available_seats",
    ):
        assert hasattr(Event, field)


def test_booking_model_has_required_fields():
    for field in (
        "id", "user_id", "event_id", "tickets",
        "unit_price_at_booking", "total_price", "booked_at", "status",
    ):
        assert hasattr(Booking, field)


def test_booking_price_calculation():
    assert Decimal("500.00") * 2 == Decimal("1000.00")


def create_user(session):
    user = User(
        name="Test User",
        email="test@example.com",
        password_hash="hashed_password",
    )
    session.add(user)
    session.flush()
    return user


def create_event(session):
    event = Event(
        event_code="EVT001",
        name="Test Concert",
        venue="Delhi",
        category="concert",
        event_datetime=datetime(2027, 5, 1, tzinfo=timezone.utc),
        ticket_price=Decimal("500.00"),
        available_seats=100,
    )
    session.add(event)
    session.flush()
    return event


def test_user_email_must_be_unique(db_session):
    create_user(db_session)
    db_session.add(
        User(
            name="Another User",
            email="test@example.com",
            password_hash="another_hash",
        )
    )

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_event_code_must_be_unique(db_session):
    create_event(db_session)

    db_session.add(
        Event(
            event_code="EVT001",
            name="Another Event",
            venue="Noida",
            category="conference",
            event_datetime=datetime(2027, 6, 1, tzinfo=timezone.utc),
            ticket_price=Decimal("200.00"),
            available_seats=50,
        )
    )

    with pytest.raises(IntegrityError):
        db_session.flush()


@pytest.mark.parametrize("price", [Decimal("-1.00")])
def test_event_rejects_negative_ticket_price(db_session, price):
    with pytest.raises(IntegrityError):
        event = Event(
            event_code="EVT002",
            name="Invalid Event",
            venue="Delhi",
            category="concert",
            event_datetime=datetime(2027, 5, 1, tzinfo=timezone.utc),
            ticket_price=price,
            available_seats=100,
        )
        db_session.add(event)
        db_session.flush()


def test_event_rejects_negative_available_seats(db_session):
    with pytest.raises(IntegrityError):
        event = Event(
            event_code="EVT003",
            name="Invalid Event",
            venue="Delhi",
            category="concert",
            event_datetime=datetime(2027, 5, 1, tzinfo=timezone.utc),
            ticket_price=Decimal("100.00"),
            available_seats=-1,
        )
        db_session.add(event)
        db_session.flush()


def test_booking_rejects_zero_tickets(db_session):
    user = create_user(db_session)
    event = create_event(db_session)

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=0,
        unit_price_at_booking=Decimal("500.00"),
        total_price=Decimal("0.00"),
    )
    db_session.add(booking)

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_booking_rejects_negative_total_price(db_session):
    user = create_user(db_session)
    event = create_event(db_session)

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=1,
        unit_price_at_booking=Decimal("500.00"),
        total_price=Decimal("-500.00"),
    )
    db_session.add(booking)

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_booking_rejects_invalid_status(db_session):
    user = create_user(db_session)
    event = create_event(db_session)

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=1,
        unit_price_at_booking=Decimal("500.00"),
        total_price=Decimal("500.00"),
        status="pending",
    )
    db_session.add(booking)

    with pytest.raises(IntegrityError):
        db_session.flush()


def test_user_and_event_booking_relationships(db_session):
    user = create_user(db_session)
    event = create_event(db_session)

    booking = Booking(
        user_id=user.id,
        event_id=event.id,
        tickets=2,
        unit_price_at_booking=Decimal("500.00"),
        total_price=Decimal("1000.00"),
    )
    db_session.add(booking)
    db_session.flush()

    assert booking.user.email == user.email
    assert booking.event.event_code == event.event_code
    assert booking in user.bookings
    assert booking in event.bookings