from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class BookingCreate(BaseModel):
    tickets: int = Field(ge=1)


class AddSeatsRequest(BaseModel):
    seats: int = Field(ge=1)


class BookingResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    user_id: UUID
    event_id: UUID
    tickets: int
    unit_price_at_booking: Decimal
    total_price: Decimal
    booked_at: datetime
    status: str