from datetime import datetime, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.event import Event


def create_event(db: Session, event_data: dict) -> Event:
    existing_event = db.scalar(
        select(Event).where(
            Event.event_code == event_data["event_code"]
        )
    )

    if existing_event:
        raise ValueError("Event code already exists")

    event = Event(**event_data)
    db.add(event)

    try:
        db.commit()
        db.refresh(event)
    except IntegrityError:
        db.rollback()
        raise ValueError("Event code already exists")

    return event


def list_upcoming_events(db: Session) -> list[Event]:
    now = datetime.now(timezone.utc)

    return list(
        db.scalars(
            select(Event)
            .where(Event.event_datetime > now)
            .order_by(Event.event_datetime.asc())
        ).all()
    )


def search_events(
    db: Session,
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    start_date: datetime | None = None,
    end_date: datetime | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
) -> list[Event]:
    query = select(Event)

    if name:
        query = query.where(Event.name.ilike(f"%{name}%"))

    if venue:
        query = query.where(Event.venue.ilike(f"%{venue}%"))

    if category:
        query = query.where(Event.category.ilike(f"%{category}%"))

    if start_date:
        query = query.where(Event.event_datetime >= start_date)

    if end_date:
        query = query.where(Event.event_datetime <= end_date)

    if min_price is not None:
        query = query.where(Event.ticket_price >= min_price)

    if max_price is not None:
        query = query.where(Event.ticket_price <= max_price)

    query = query.order_by(Event.event_datetime.asc())

    return list(db.scalars(query).all())


def update_event(
    db: Session,
    event_id: UUID,
    update_data: dict,
) -> Event:
    event = db.get(Event, event_id)

    if event is None:
        raise LookupError("Event not found")

    new_code = update_data.get("event_code")

    if new_code and new_code != event.event_code:
        existing = db.scalar(
            select(Event).where(Event.event_code == new_code)
        )
        if existing:
            raise ValueError("Event code already exists")

    for field, value in update_data.items():
        setattr(event, field, value)

    try:
        db.commit()
        db.refresh(event)
    except IntegrityError:
        db.rollback()
        raise ValueError("Event code already exists")

    return event


def delete_event(db: Session, event_id: UUID) -> None:
    event = db.get(Event, event_id)

    if event is None:
        raise LookupError("Event not found")

    db.delete(event)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise ValueError("Cannot delete an event that has bookings")