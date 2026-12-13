from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.booking import Booking
from app.models.event import Event
from sqlalchemy.orm import Session, selectinload


def book_tickets(
    db: Session,
    event_id: UUID,
    user_id: UUID,
    tickets: int,
) -> Booking:
    if tickets < 1:
        raise ValueError("At least one ticket must be booked")

    event = db.scalar(
        select(Event)
        .where(Event.id == event_id)
        .with_for_update()
    )

    if event is None:
        raise LookupError("Event not found")

    now = datetime.now(timezone.utc)
    event_datetime = event.event_datetime

    if event_datetime.tzinfo is None:
        event_datetime = event_datetime.replace(tzinfo=timezone.utc)

    if event_datetime <= now:
        raise ValueError("Cannot book tickets for a past event")

    if tickets > event.available_seats:
        raise ValueError("Not enough seats available")

    unit_price = Decimal(str(event.ticket_price))
    total_price = unit_price * tickets

    booking = Booking(
        user_id=user_id,
        event_id=event.id,
        tickets=tickets,
        unit_price_at_booking=unit_price,
        total_price=total_price,
        status="confirmed",
    )

    event.available_seats -= tickets
    db.add(booking)

    try:
        db.commit()
        db.refresh(booking)
    except Exception:
        db.rollback()
        raise

    return booking


def get_user_bookings(
    db: Session,
    user_id: UUID,
) -> list[Booking]:
    return list(
        db.scalars(
            select(Booking)
            .options(selectinload(Booking.event))
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc())
        ).all()
    )


def cancel_booking(
    db: Session,
    booking_id: UUID,
    user_id: UUID,
) -> Booking:
    booking = db.scalar(
        select(Booking)
        .where(Booking.id == booking_id)
        .with_for_update()
    )

    if booking is None:
        raise LookupError("Booking not found")

    if booking.user_id != user_id:
        raise PermissionError("You can only cancel your own bookings")

    if booking.status == "cancelled":
        raise ValueError("Booking has already been cancelled")

    event = db.scalar(
        select(Event)
        .where(Event.id == booking.event_id)
        .with_for_update()
    )

    if event is None:
        raise LookupError("Event not found")

    event_datetime = event.event_datetime
    if event_datetime.tzinfo is None:
        event_datetime = event_datetime.replace(tzinfo=timezone.utc)

    if event_datetime <= datetime.now(timezone.utc):
        raise ValueError("Cannot cancel booking after the event has started")

    booking.status = "cancelled"
    event.available_seats += booking.tickets

    try:
        db.commit()
        db.refresh(booking)
    except Exception:
        db.rollback()
        raise

    return booking


def add_event_seats(
    db: Session,
    event_id: UUID,
    seats: int,
) -> Event:
    if seats < 1:
        raise ValueError("At least one seat must be added")

    event = db.get(Event, event_id)

    if event is None:
        raise LookupError("Event not found")

    event.available_seats += seats

    try:
        db.commit()
        db.refresh(event)
    except Exception:
        db.rollback()
        raise

    return event