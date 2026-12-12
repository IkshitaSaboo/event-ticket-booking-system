import pytest
from fastapi import HTTPException

from app.core.dependencies import get_current_admin
from app.models.user import User


def test_admin_user_is_authorized():
    admin = User(
        name="Admin User",
        email="admin@example.com",
        password_hash="hashed-password",
        role="admin",
    )

    result = get_current_admin(admin)

    assert result is admin


def test_normal_user_is_forbidden():
    user = User(
        name="Regular User",
        email="user@example.com",
        password_hash="hashed-password",
        role="user",
    )

    with pytest.raises(HTTPException) as exc_info:
        get_current_admin(user)

    assert exc_info.value.status_code == 403
    assert exc_info.value.detail == "Admin privileges required"