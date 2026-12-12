from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker


SessionFactory = sessionmaker[Session]

_engine: Engine | None = None
SessionLocal: SessionFactory | None = None


def create_database_engine(database_url: str) -> Engine:
    """Create and return a SQLAlchemy database engine."""
    return create_engine(
        database_url,
        pool_pre_ping=True,
    )


def create_session_factory(engine: Engine) -> SessionFactory:
    """Create a session factory bound to the database engine."""
    return sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )


def configure_database(database_url: str) -> Engine:
    """Initialize the engine and bind the session factory."""
    global _engine, SessionLocal

    if _engine is not None:
        _engine.dispose()

    _engine = create_database_engine(database_url)
    SessionLocal = create_session_factory(_engine)

    return _engine


def get_db() -> Generator[Session, None, None]:
    """Provide a database session and always close it."""
    if SessionLocal is None:
        raise RuntimeError("Database is not configured.")

    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


def dispose_database() -> None:
    """Dispose the engine and reset database configuration."""
    global _engine, SessionLocal

    if _engine is not None:
        _engine.dispose()

    _engine = None
    SessionLocal = None