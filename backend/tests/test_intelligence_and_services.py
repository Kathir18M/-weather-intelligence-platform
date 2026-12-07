"""Tests for air quality, historical weather, rule-based intelligence, and YouTube."""

from datetime import date, timedelta
from unittest.mock import patch

from fastapi.testclient import TestClient
import httpx

from app.main import app
from app.schemas.weather import AirQualityData, CurrentWeather, DailyForecastItem
from app.services.intelligence_service import analyze_weather_intelligence

client = TestClient(app)


def _mock_client(handler):
    return httpx.AsyncClient(transport=httpx.MockTransport(handler))


def test_air_quality_endpoint_success() -> None:
    """Verify /api/weather/air-quality parses metrics and handles missing fields."""

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v1/air-quality"
        return httpx.Response(
            200,
            json={
                "latitude": 13.08,
                "longitude": 80.27,
                "timezone": "Asia/Kolkata",
                "current": {
                    "time": "2026-12-08T00:00",
                    "european_aqi": 42,
                    "us_aqi": 72,
                    "pm2_5": 22.4,
                    "pm10": None,
                    "carbon_monoxide": 310.0,
                    "nitrogen_dioxide": 18.5,
                    "ozone": 44.0,
                },
            },
        )

    with patch(
        "app.services.air_quality_service.httpx.AsyncClient",
        return_value=_mock_client(handler),
    ):
        res = client.get(
            "/api/weather/air-quality",
            params={"latitude": 13.08, "longitude": 80.27},
        )

    assert res.status_code == 200
    body = res.json()
    assert body["air_quality"]["category"] == "Moderate"
    assert body["air_quality"]["pm2_5"] == 22.4
    assert body["air_quality"]["pm10"] is None


def test_historical_weather_success() -> None:
    """Verify /api/weather/historical parses archive data and computes summary."""
    end_d = date.today() - timedelta(days=3)
    start_d = end_d - timedelta(days=2)

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v1/archive"
        return httpx.Response(
            200,
            json={
                "latitude": 13.08,
                "longitude": 80.27,
                "timezone": "Asia/Kolkata",
                "daily": {
                    "time": [
                        start_d.isoformat(),
                        (start_d + timedelta(days=1)).isoformat(),
                        end_d.isoformat(),
                    ],
                    "weather_code": [1, 61, 2],
                    "temperature_2m_max": [30.0, 28.0, 29.0],
                    "temperature_2m_min": [23.0, 22.0, 23.0],
                    "temperature_2m_mean": [26.5, 25.0, 26.0],
                    "precipitation_sum": [0.0, 12.5, 1.0],
                    "wind_speed_10m_max": [15.0, 24.0, 18.0],
                },
            },
        )

    with patch(
        "app.services.historical_service.httpx.AsyncClient",
        return_value=_mock_client(handler),
    ):
        res = client.get(
            "/api/weather/historical",
            params={
                "latitude": 13.08,
                "longitude": 80.27,
                "start_date": start_d.isoformat(),
                "end_date": end_d.isoformat(),
            },
        )

    assert res.status_code == 200
    data = res.json()
    assert data["summary"]["days_count"] == 3
    assert data["summary"]["total_precipitation"] == 13.5
    assert data["summary"]["max_wind_speed"] == 24.0


def test_historical_weather_rejects_future_date() -> None:
    """Verify future or too-recent dates are rejected with HTTP 400."""
    tomorrow = (date.today() + timedelta(days=1)).isoformat()
    yesterday = (date.today() - timedelta(days=5)).isoformat()
    res = client.get(
        "/api/weather/historical",
        params={
            "latitude": 13.08,
            "longitude": 80.27,
            "start_date": yesterday,
            "end_date": tomorrow,
        },
    )
    assert res.status_code == 400


def test_rule_based_weather_intelligence() -> None:
    """Verify deterministic rule triggers and non-AI transparency metadata."""
    current = CurrentWeather(
        time="2026-12-08T12:00",
        temperature=39.0,
        apparent_temperature=42.5,
        relative_humidity=88.0,
        weather_code=63,
        weather_description="Moderate rain",
        precipitation=4.2,
        cloud_cover=90.0,
        pressure=1004.0,
        wind_speed=52.0,
        wind_direction=180.0,
        uv_index=9.0,
    )
    daily = [
        DailyForecastItem(
            date="2026-12-08",
            weather_code=63,
            weather_description="Moderate rain",
            temperature_max=39.0,
            temperature_min=24.0,
            sunrise="2026-12-08T06:15",
            sunset="2026-12-08T17:45",
            uv_index_max=9.0,
            precipitation_probability_max=85.0,
        ),
        DailyForecastItem(
            date="2026-12-09",
            weather_code=1,
            weather_description="Mainly clear",
            temperature_max=35.0,
            temperature_min=22.0,
            sunrise="2026-12-09T06:15",
            sunset="2026-12-09T17:45",
            uv_index_max=8.0,
            precipitation_probability_max=10.0,
        ),
    ]
    aq = AirQualityData(
        time="2026-12-08T12:00",
        european_aqi=80,
        us_aqi=165,
        pm2_5=75.0,
        pm10=110.0,
        carbon_monoxide=400.0,
        nitrogen_dioxide=30.0,
        ozone=60.0,
        category="Unhealthy",
        health_guidance="Limit outdoor exertion.",
    )

    result = analyze_weather_intelligence(current=current, daily=daily, air_quality=aq)
    assert result.is_rule_based is True
    ids = {rec.id for rec in result.recommendations}
    assert "extreme-heat" in ids
    assert "uv-very-high" in ids
    assert "rain-high" in ids
    assert "wind-critical" in ids
    assert "high-humidity" in ids
    assert "aqi-unhealthy" in ids
    assert "temp-swing" in ids


def test_youtube_missing_key_graceful_fallback() -> None:
    """Verify /api/weather/videos returns a configuration message when key is unset."""
    with patch("app.services.youtube_service.settings.youtube_api_key", ""):
        res = client.get(
            "/api/weather/videos",
            params={"condition": "Moderate rain", "location": "Chennai"},
        )

    assert res.status_code == 200
    body = res.json()
    assert body["available"] is False
    assert body["videos"] == []
    assert "YOUTUBE_API_KEY" in body["message"]


def test_youtube_valid_key_returns_videos() -> None:
    """Verify /api/weather/videos parses YouTube Data API v3 results when configured."""

    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/youtube/v3/search"
        return httpx.Response(
            200,
            json={
                "items": [
                    {
                        "id": {"videoId": "abc123"},
                        "snippet": {
                            "title": "Rainy Day Safety Guide",
                            "channelTitle": "WeatherEdu",
                            "description": "Tips for heavy rain.",
                            "publishedAt": "2026-01-01T00:00:00Z",
                            "thumbnails": {"medium": {"url": "https://img.example/1.jpg"}},
                        },
                    }
                ]
            },
        )

    with (
        patch("app.services.youtube_service.settings.youtube_api_key", "test-key"),
        patch(
            "app.services.youtube_service.httpx.AsyncClient",
            return_value=_mock_client(handler),
        ),
    ):
        res = client.get("/api/weather/videos", params={"condition": "Moderate rain"})

    assert res.status_code == 200
    body = res.json()
    assert body["available"] is True
    assert len(body["videos"]) == 1
    assert body["videos"][0]["url"] == "https://www.youtube.com/watch?v=abc123"
