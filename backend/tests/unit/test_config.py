import pytest
from pydantic import ValidationError

from app.core.config import Settings


def test_settings_load_database_url_from_environment(monkeypatch):
    database_url = (
        "postgresql+psycopg://test_user:test_password"
        "@localhost:5432/event_booking_db"
    )

    monkeypatch.setenv("DATABASE_URL", database_url)

    monkeypatch.setenv("SECRET_KEY", "test-only-secret-key-for-unit-tests")

    settings = Settings(_env_file=None)

    assert settings.database_url == database_url


def test_settings_have_default_app_name(monkeypatch):
    monkeypatch.setenv(
        "DATABASE_URL",
        "postgresql+psycopg://test:test@localhost:5432/event_booking_db",
    )

    monkeypatch.setenv("SECRET_KEY", "test-only-secret-key-for-unit-tests")

    settings = Settings(_env_file=None)

    assert settings.app_name == "Event Ticket Booking System"


def test_database_url_is_required(monkeypatch):
    monkeypatch.delenv("DATABASE_URL", raising=False)

    with pytest.raises(ValidationError):
        Settings(_env_file=None)