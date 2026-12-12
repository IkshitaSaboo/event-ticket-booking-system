from fastapi import FastAPI

from app.api.routes.auth import router as auth_router

app = FastAPI(
    title="Event Ticket Booking System",
    version="1.0.0",
)

app.include_router(auth_router)


@app.get("/health")
def health_check():
    return {"status": "healthy"}