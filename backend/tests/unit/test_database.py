import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session

from app.db import session as db_session

from app.db.session import (
    create_database_engine,
    create_session_factory,
    get_db,
)


def test_create_database_engine():
    database_url = "sqlite+pysqlite:///:memory:"

    engine = create_database_engine(database_url)

    assert engine.url.drivername == "sqlite+pysqlite"
    assert engine.pool is not None

    engine.dispose()


def test_create_session_factory():
    engine = create_engine("sqlite+pysqlite:///:memory:")

    session_factory = create_session_factory(engine)

    session = session_factory()

    assert isinstance(session, Session)
    assert session.autoflush is False
    assert session.expire_on_commit is False

    session.close()
    engine.dispose()


def test_get_db_closes_session(monkeypatch):
    class FakeSession:
        closed = False

        def close(self):
            self.closed = True

    fake_session = FakeSession()

    monkeypatch.setattr(
        "app.db.session.SessionLocal",
        lambda: fake_session,
    )

    db_generator = get_db()

    yielded_session = next(db_generator)

    assert yielded_session is fake_session

    with pytest.raises(StopIteration):
        next(db_generator)

    assert fake_session.closed is True

    def test_configure_database_binds_session_factory(monkeypatch):
        monkeypatch.setattr(db_session, "_engine", None)
        monkeypatch.setattr(db_session, "SessionLocal", None)

        database_url = "sqlite+pysqlite:///:memory:"

        engine = db_session.configure_database(database_url)

        assert db_session.SessionLocal is not None
        assert db_session.SessionLocal.kw["bind"] is engine

        db_session.dispose_database()


def test_get_db_raises_when_database_is_not_configured(monkeypatch):
    monkeypatch.setattr(db_session, "SessionLocal", None)

    with pytest.raises(RuntimeError, match="Database is not configured"):
        next(db_session.get_db())


def test_dispose_database_resets_engine_and_session_factory(monkeypatch):
    class FakeEngine:
        disposed = False

        def dispose(self):
            self.disposed = True

    fake_engine = FakeEngine()

    monkeypatch.setattr(db_session, "_engine", fake_engine)
    monkeypatch.setattr(db_session, "SessionLocal", lambda: None)

    db_session.dispose_database()

    assert fake_engine.disposed is True
    assert db_session._engine is None
    assert db_session.SessionLocal is None