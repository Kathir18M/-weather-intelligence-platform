"""Smoke tests for application initialization and health endpoint."""

from fastapi.testclient import TestClient

from app.main import app


def test_health_check() -> None:
    """Verify GET /health returns 200 OK with expected payload."""
    client = TestClient(app)
    response = client.get("/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "ok"
    assert "environment" in payload
