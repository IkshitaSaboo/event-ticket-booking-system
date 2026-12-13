from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class BookingCreate(BaseModel):
    tickets: int = Field(ge=1)


class AddSeatsRequest(BaseModel):
    seats: int = Field(ge=1)


class BookingEventResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    name: str
    venue: str
    event_datetime: datetime


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    event_id: UUID
    event: BookingEventResponse
    tickets: int
    unit_price_at_booking: Decimal
    total_price: Decimal
    booked_at: datetime
    status: str