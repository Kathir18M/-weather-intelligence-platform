"""SQLAlchemy 2.x database engine, session factory, and declarative base."""

from collections.abc import Generator

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import settings


class Base(DeclarativeBase):
    """Base class for all SQLAlchemy ORM models."""


def _build_engine():
    db_url = settings.database_url.strip()
    if not db_url:
        return None
    return create_engine(
        db_url,
        pool_pre_ping=True,
        future=True,
    )


engine = _build_engine()
SessionLocal = (
    sessionmaker(autocommit=False, autoflush=False, bind=engine, future=True)
    if engine is not None
    else None
)


def get_db() -> Generator[Session, None, None]:
    """Yield a transactional database session per request."""
    if SessionLocal is None:
        raise RuntimeError(
            "DATABASE_URL is not configured. Set DATABASE_URL in backend/.env."
        )
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
