from fastapi import FastAPI

from app.api.routes.auth import router as auth_router
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import get_settings
from app.db.session import configure_database
from app.api.routes.events import router as events_router
from app.api.routes.booking import router as bookings_router


app = FastAPI(
    title="Event Ticket Booking System",
    version="1.0.0",
)

configure_database(get_settings().database_url)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


app.include_router(auth_router)
app.include_router(events_router)
app.include_router(bookings_router)



@app.get("/health")
def health_check():
    return {"status": "healthy"}