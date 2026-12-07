"""SQLAlchemy ORM model for persisted weather records."""

from datetime import date, datetime
from typing import Any

from sqlalchemy import Date, DateTime, Float, Index, JSON, String, UniqueConstraint, func
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.database.session import Base


class WeatherRecord(Base):
    """Persisted weather search and snapshot record."""

    __tablename__ = "weather_records"
    __table_args__ = (
        Index("ix_weather_records_coords", "latitude", "longitude"),
        Index("ix_weather_records_dates", "start_date", "end_date"),
        UniqueConstraint(
            "location_name",
            "latitude",
            "longitude",
            "start_date",
            "end_date",
            name="uq_weather_records_location_dates",
        ),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    location_name: Mapped[str] = mapped_column(String(200), nullable=False, index=True)
    country: Mapped[str | None] = mapped_column(String(120), nullable=True)
    latitude: Mapped[float] = mapped_column(Float, nullable=False)
    longitude: Mapped[float] = mapped_column(Float, nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    weather_data: Mapped[dict[str, Any]] = mapped_column(
        JSON().with_variant(JSONB(), "postgresql"),
        nullable=False,
        default=dict,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
