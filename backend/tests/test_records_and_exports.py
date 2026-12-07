"""CRUD and multi-format export tests using an isolated SQLite test database."""

from collections.abc import Generator

from fastapi.testclient import TestClient
import pytest
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from app.database.session import Base, get_db
from app.main import app


@pytest.fixture()
def db_client() -> Generator[TestClient, None, None]:
    """Provide a TestClient backed by a fresh in-memory SQLite database."""
    engine = create_engine(
        "sqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    Base.metadata.create_all(bind=engine)

    def override_get_db() -> Generator[Session, None, None]:
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def test_crud_weather_records_lifecycle(db_client: TestClient) -> None:
    """Verify Create, Read, Update, Delete, duplicate prevention, and 404 handling."""
    payload = {
        "location_name": "Chennai",
        "country": "India",
        "latitude": 13.0827,
        "longitude": 80.2707,
        "start_date": "2026-12-07",
        "end_date": "2026-12-11",
        "weather_data": {
            "current": {"temperature": 28.5, "weather_description": "Partly cloudy"}
        },
    }

    # Create
    create_res = db_client.post("/api/weather/records", json=payload)
    assert create_res.status_code == 201
    created = create_res.json()
    record_id = created["id"]
    assert created["location_name"] == "Chennai"

    # Duplicate rejected with 409
    dup_res = db_client.post("/api/weather/records", json=payload)
    assert dup_res.status_code == 409

    # List with pagination
    list_res = db_client.get(
        "/api/weather/records",
        params={"page": 1, "page_size": 5, "sort_by": "location_name", "sort_order": "asc"},
    )
    assert list_res.status_code == 200
    assert list_res.json()["total"] == 1

    # Get single
    get_res = db_client.get(f"/api/weather/records/{record_id}")
    assert get_res.status_code == 200
    assert get_res.json()["id"] == record_id

    # Update
    upd_res = db_client.put(
        f"/api/weather/records/{record_id}",
        json={"location_name": "Chennai Metro", "end_date": "2026-12-12"},
    )
    assert upd_res.status_code == 200
    assert upd_res.json()["location_name"] == "Chennai Metro"

    # Invalid date range on update -> 400
    bad_upd = db_client.put(
        f"/api/weather/records/{record_id}",
        json={"start_date": "2026-12-20", "end_date": "2026-12-10"},
    )
    assert bad_upd.status_code == 400

    # Delete
    del_res = db_client.delete(f"/api/weather/records/{record_id}")
    assert del_res.status_code == 204

    # Missing after delete -> 404
    missing_res = db_client.get(f"/api/weather/records/{record_id}")
    assert missing_res.status_code == 404


def test_create_record_invalid_date_range(db_client: TestClient) -> None:
    """Verify start_date > end_date fails validation."""
    res = db_client.post(
        "/api/weather/records",
        json={
            "location_name": "London",
            "country": "UK",
            "latitude": 51.5,
            "longitude": -0.12,
            "start_date": "2026-12-15",
            "end_date": "2026-12-10",
            "weather_data": {},
        },
    )
    assert res.status_code == 422


def test_export_formats_populated_and_empty(db_client: TestClient) -> None:
    """Verify JSON, CSV, XML, Markdown, and PDF exports for empty and populated DB."""
    # Empty dataset exports
    for fmt, expected_mime in [
        ("json", "application/json"),
        ("csv", "text/csv"),
        ("xml", "application/xml"),
        ("markdown", "text/markdown"),
        ("pdf", "application/pdf"),
    ]:
        empty_res = db_client.get(f"/api/weather/export/{fmt}")
        assert empty_res.status_code == 200
        assert expected_mime in empty_res.headers["content-type"]

    # Insert a record
    db_client.post(
        "/api/weather/records",
        json={
            "location_name": "Tokyo",
            "country": "Japan",
            "latitude": 35.6762,
            "longitude": 139.6503,
            "start_date": "2026-12-07",
            "end_date": "2026-12-11",
            "weather_data": {"current": {"temperature": 14.2, "weather_description": "Clear sky"}},
        },
    )

    json_res = db_client.get("/api/weather/export/json")
    assert json_res.status_code == 200
    assert json_res.json()["record_count"] == 1

    csv_res = db_client.get("/api/weather/export/csv")
    assert "Tokyo" in csv_res.text

    xml_res = db_client.get("/api/weather/export/xml")
    assert "<location_name>Tokyo</location_name>" in xml_res.text

    md_res = db_client.get("/api/weather/export/markdown")
    assert "| Tokyo |" in md_res.text

    pdf_res = db_client.get("/api/weather/export/pdf")
    assert pdf_res.content.startswith(b"%PDF")
