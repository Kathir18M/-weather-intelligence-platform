"""Automated tests for weather and geocoding endpoints using mocked HTTP responses."""

from unittest.mock import patch

from fastapi.testclient import TestClient
import httpx

from app.main import app

client = TestClient(app)


def _mock_async_client(handler):
    """Build an httpx.AsyncClient factory backed by a MockTransport handler."""
    transport = httpx.MockTransport(handler)
    return httpx.AsyncClient(transport=transport)


def test_search_locations_success() -> None:
    """Verify GET /api/weather/search returns up to five formatted locations."""

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v1/search"
        assert request.url.params["name"] == "Chennai"
        return httpx.Response(
            200,
            json={
                "results": [
                    {
                        "name": "Chennai",
                        "country": "India",
                        "admin1": "Tamil Nadu",
                        "latitude": 13.08784,
                        "longitude": 80.27847,
                    }
                ]
            },
        )

    with patch(
        "app.services.geocoding_service.httpx.AsyncClient",
        return_value=_mock_async_client(handler),
    ):
        response = client.get("/api/weather/search", params={"location": "Chennai"})

    assert response.status_code == 200
    data = response.json()
    assert data["query"] == "Chennai"
    assert len(data["results"]) == 1
    assert data["results"][0]["name"] == "Chennai"
    assert data["results"][0]["country"] == "India"
    assert data["results"][0]["administrative_region"] == "Tamil Nadu"


def test_search_locations_empty_query() -> None:
    """Verify whitespace-only location search returns 400."""
    response = client.get("/api/weather/search", params={"location": "   "})
    assert response.status_code == 400


def test_search_locations_not_found() -> None:
    """Verify empty Open-Meteo geocoding results return 404."""

    def handler(_: httpx.Request) -> httpx.Response:
        return httpx.Response(200, json={"generationtime_ms": 0.5})

    with patch(
        "app.services.geocoding_service.httpx.AsyncClient",
        return_value=_mock_async_client(handler),
    ):
        response = client.get("/api/weather/search", params={"location": "NowhereXYZ"})

    assert response.status_code == 404


def test_current_weather_success() -> None:
    """Verify GET /api/weather/current parses Open-Meteo current conditions."""

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v1/forecast"
        assert request.url.params["timezone"] == "auto"
        assert request.url.params["forecast_days"] == "5"
        return httpx.Response(
            200,
            json={
                "latitude": 13.0827,
                "longitude": 80.2707,
                "timezone": "Asia/Kolkata",
                "current": {
                    "time": "2026-12-07T23:30",
                    "temperature_2m": 27.4,
                    "apparent_temperature": 30.1,
                    "relative_humidity_2m": 78,
                    "weather_code": 2,
                    "precipitation": 0.0,
                    "cloud_cover": 40,
                    "pressure_msl": 1012.3,
                    "wind_speed_10m": 14.2,
                    "wind_direction_10m": 65,
                    "uv_index": 0.0,
                },
            },
        )

    with patch(
        "app.services.weather_service.httpx.AsyncClient",
        return_value=_mock_async_client(handler),
    ):
        response = client.get(
            "/api/weather/current",
            params={"latitude": 13.0827, "longitude": 80.2707},
        )

    assert response.status_code == 200
    data = response.json()
    assert data["timezone"] == "Asia/Kolkata"
    assert data["current"]["temperature"] == 27.4
    assert data["current"]["weather_description"] == "Partly cloudy"
    assert data["current"]["pressure"] == 1012.3


def test_forecast_weather_success() -> None:
    """Verify GET /api/weather/forecast returns 5-day daily forecast."""

    def handler(_: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "latitude": 13.0827,
                "longitude": 80.2707,
                "timezone": "Asia/Kolkata",
                "daily": {
                    "time": [
                        "2026-12-07",
                        "2026-12-08",
                        "2026-12-09",
                        "2026-12-10",
                        "2026-12-11",
                    ],
                    "weather_code": [2, 61, 3, 1, 0],
                    "temperature_2m_max": [30.1, 28.5, 29.0, 30.4, 31.0],
                    "temperature_2m_min": [24.2, 23.8, 23.5, 24.0, 24.1],
                    "sunrise": [
                        "2026-12-07T06:21",
                        "2026-12-08T06:22",
                        "2026-12-09T06:22",
                        "2026-12-10T06:23",
                        "2026-12-11T06:23",
                    ],
                    "sunset": [
                        "2026-12-07T17:42",
                        "2026-12-08T17:43",
                        "2026-12-09T17:43",
                        "2026-12-10T17:43",
                        "2026-12-11T17:44",
                    ],
                    "uv_index_max": [6.5, 5.1, 6.0, 7.2, 7.4],
                    "precipitation_probability_max": [20, 75, 35, 10, 5],
                },
            },
        )

    with patch(
        "app.services.weather_service.httpx.AsyncClient",
        return_value=_mock_async_client(handler),
    ):
        response = client.get(
            "/api/weather/forecast",
            params={"latitude": 13.0827, "longitude": 80.2707},
        )

    assert response.status_code == 200
    data = response.json()
    assert len(data["daily"]) == 5
    assert data["daily"][1]["weather_description"] == "Slight rain"
    assert data["daily"][1]["precipitation_probability_max"] == 75


def test_invalid_coordinates_validation() -> None:
    """Verify out-of-range latitude or longitude returns 422."""
    bad_lat = client.get("/api/weather/current", params={"latitude": 95, "longitude": 80})
    bad_lon = client.get("/api/weather/forecast", params={"latitude": 13, "longitude": 185})
    assert bad_lat.status_code == 422
    assert bad_lon.status_code == 422


def test_external_api_timeout() -> None:
    """Verify upstream timeout maps to HTTP 504."""

    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("Timed out", request=request)

    with patch(
        "app.services.weather_service.httpx.AsyncClient",
        return_value=_mock_async_client(handler),
    ):
        response = client.get(
            "/api/weather/current",
            params={"latitude": 13.0827, "longitude": 80.2707},
        )

    assert response.status_code == 504


def test_external_api_unavailable() -> None:
    """Verify upstream connection error maps to HTTP 503."""

    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Connection refused", request=request)

    with patch(
        "app.services.geocoding_service.httpx.AsyncClient",
        return_value=_mock_async_client(handler),
    ):
        response = client.get("/api/weather/search", params={"location": "London"})

    assert response.status_code == 503


def test_invalid_external_api_response() -> None:
    """Verify malformed upstream JSON maps to HTTP 502."""

    def handler(_: httpx.Request) -> httpx.Response:
        return httpx.Response(200, content=b"not-valid-json")

    with patch(
        "app.services.weather_service.httpx.AsyncClient",
        return_value=_mock_async_client(handler),
    ):
        response = client.get(
            "/api/weather/forecast",
            params={"latitude": 13.0827, "longitude": 80.2707},
        )

    assert response.status_code == 502
