"""CRUD service for persisted weather records."""

from datetime import date
import math

from sqlalchemy import asc, desc, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.exceptions import InvalidQueryError, WeatherServiceError
from app.models.weather_record import WeatherRecord
from app.schemas.weather import (
    PaginatedWeatherRecords,
    WeatherRecordCreate,
    WeatherRecordOut,
    WeatherRecordUpdate,
)

SORT_COLUMNS = {
    "created_at": WeatherRecord.created_at,
    "updated_at": WeatherRecord.updated_at,
    "location_name": WeatherRecord.location_name,
    "start_date": WeatherRecord.start_date,
}


class RecordNotFoundError(WeatherServiceError):
    """Raised when a weather record ID does not exist."""

    def __init__(self, record_id: int) -> None:
        super().__init__(f"Weather record {record_id} not found.", status_code=404)


class DuplicateRecordError(WeatherServiceError):
    """Raised when attempting to insert a duplicate weather record."""

    def __init__(self) -> None:
        super().__init__(
            "A weather record for this location and date range already exists.",
            status_code=409,
        )


def create_weather_record(db: Session, payload: WeatherRecordCreate) -> WeatherRecord:
    """Create and persist a new weather record."""
    normalized_name = payload.location_name.strip()
    if not normalized_name:
        raise InvalidQueryError("location_name cannot be empty.")

    existing = db.execute(
        select(WeatherRecord).where(
            WeatherRecord.location_name == normalized_name,
            WeatherRecord.latitude == payload.latitude,
            WeatherRecord.longitude == payload.longitude,
            WeatherRecord.start_date == payload.start_date,
            WeatherRecord.end_date == payload.end_date,
        )
    ).scalar_one_or_none()
    if existing is not None:
        raise DuplicateRecordError()

    record = WeatherRecord(
        location_name=normalized_name,
        country=payload.country.strip() if payload.country else None,
        latitude=payload.latitude,
        longitude=payload.longitude,
        start_date=payload.start_date,
        end_date=payload.end_date,
        weather_data=payload.weather_data,
    )
    db.add(record)
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateRecordError() from exc
    db.refresh(record)
    return record


def list_weather_records(
    db: Session,
    page: int = 1,
    page_size: int = 10,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    location_name: str | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
) -> PaginatedWeatherRecords:
    """List saved weather records with pagination, sorting, and optional filters."""
    if sort_by not in SORT_COLUMNS:
        raise InvalidQueryError(
            f"Unsupported sort_by '{sort_by}'. Choose from: {', '.join(SORT_COLUMNS)}."
        )
    if sort_order not in ("asc", "desc"):
        raise InvalidQueryError("sort_order must be 'asc' or 'desc'.")
    if start_date and end_date and start_date > end_date:
        raise InvalidQueryError("start_date must be on or before end_date.")

    filters = []
    if location_name and location_name.strip():
        filters.append(
            WeatherRecord.location_name.ilike(f"%{location_name.strip()}%")
        )
    if start_date is not None:
        filters.append(WeatherRecord.start_date >= start_date)
    if end_date is not None:
        filters.append(WeatherRecord.end_date <= end_date)

    count_stmt = select(func.count()).select_from(WeatherRecord).where(*filters)
    total = int(db.execute(count_stmt).scalar_one())

    order_col = SORT_COLUMNS[sort_by]
    order_expr = desc(order_col) if sort_order == "desc" else asc(order_col)

    stmt = (
        select(WeatherRecord)
        .where(*filters)
        .order_by(order_expr, desc(WeatherRecord.id))
        .offset((page - 1) * page_size)
        .limit(page_size)
    )
    rows = db.execute(stmt).scalars().all()
    total_pages = max(1, math.ceil(total / page_size)) if total > 0 else 1

    return PaginatedWeatherRecords(
        items=[WeatherRecordOut.model_validate(row) for row in rows],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


def get_weather_record_by_id(db: Session, record_id: int) -> WeatherRecord:
    """Fetch a single weather record by primary key or raise 404."""
    record = db.get(WeatherRecord, record_id)
    if record is None:
        raise RecordNotFoundError(record_id)
    return record


def update_weather_record(
    db: Session,
    record_id: int,
    payload: WeatherRecordUpdate,
) -> WeatherRecord:
    """Update an existing weather record with date-range validation."""
    record = get_weather_record_by_id(db, record_id)

    new_location = (
        payload.location_name.strip()
        if payload.location_name is not None
        else record.location_name
    )
    if not new_location:
        raise InvalidQueryError("location_name cannot be empty.")

    new_start = payload.start_date if payload.start_date is not None else record.start_date
    new_end = payload.end_date if payload.end_date is not None else record.end_date
    if new_start > new_end:
        raise InvalidQueryError("start_date must be on or before end_date.")

    record.location_name = new_location
    if payload.country is not None:
        record.country = payload.country.strip() or None
    if payload.latitude is not None:
        record.latitude = payload.latitude
    if payload.longitude is not None:
        record.longitude = payload.longitude
    record.start_date = new_start
    record.end_date = new_end
    if payload.weather_data is not None:
        record.weather_data = payload.weather_data

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise DuplicateRecordError() from exc
    db.refresh(record)
    return record


def delete_weather_record(db: Session, record_id: int) -> None:
    """Delete a weather record by ID or raise 404."""
    record = get_weather_record_by_id(db, record_id)
    db.delete(record)
    db.commit()
