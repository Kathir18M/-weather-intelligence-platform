"""Async Open-Meteo weather forecast and current conditions service."""

import httpx

from app.core.exceptions import (
    ExternalAPITimeoutError,
    ExternalAPIUnavailableError,
    InvalidExternalResponseError,
)
from app.schemas.weather import (
    CurrentWeather,
    CurrentWeatherResponse,
    DailyForecastItem,
    WeatherForecastResponse,
)
from app.services.weather_codes import describe_weather_code

OPEN_METEO_FORECAST_URL = "https://api.open-meteo.com/v1/forecast"
DEFAULT_TIMEOUT_SECONDS = 10.0

CURRENT_VARIABLES = ",".join(
    [
        "temperature_2m",
        "relative_humidity_2m",
        "apparent_temperature",
        "weather_code",
        "precipitation",
        "cloud_cover",
        "pressure_msl",
        "wind_speed_10m",
        "wind_direction_10m",
        "uv_index",
    ]
)

DAILY_VARIABLES = ",".join(
    [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "sunrise",
        "sunset",
        "uv_index_max",
        "precipitation_probability_max",
    ]
)


async def _fetch_open_meteo_weather(
    latitude: float,
    longitude: float,
    client: httpx.AsyncClient | None = None,
) -> dict:
    """Fetch raw forecast and current weather payload from Open-Meteo."""
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": CURRENT_VARIABLES,
        "daily": DAILY_VARIABLES,
        "timezone": "auto",
        "forecast_days": 5,
    }

    owns_client = client is None
    http_client = client or httpx.AsyncClient(timeout=DEFAULT_TIMEOUT_SECONDS)

    try:
        response = await http_client.get(OPEN_METEO_FORECAST_URL, params=params)
    except httpx.TimeoutException as exc:
        raise ExternalAPITimeoutError("Weather service request timed out.") from exc
    except httpx.RequestError as exc:
        raise ExternalAPIUnavailableError("Weather service is currently unavailable.") from exc
    finally:
        if owns_client:
            await http_client.aclose()

    if response.status_code >= 500:
        raise ExternalAPIUnavailableError(
            f"Weather service returned server error ({response.status_code})."
        )
    if response.status_code != 200:
        raise InvalidExternalResponseError(
            f"Weather service returned unexpected status ({response.status_code})."
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise InvalidExternalResponseError("Weather service returned invalid JSON.") from exc

    if not isinstance(payload, dict):
        raise InvalidExternalResponseError("Weather service returned an unexpected payload.")

    return payload


def _parse_current_weather(payload: dict) -> CurrentWeather:
    """Parse current weather block from an Open-Meteo response."""
    current = payload.get("current")
    if not isinstance(current, dict):
        raise InvalidExternalResponseError("Missing 'current' weather data in response.")

    try:
        weather_code = int(current["weather_code"])
        uv_raw = current.get("uv_index")
        return CurrentWeather(
            time=str(current["time"]),
            temperature=float(current["temperature_2m"]),
            apparent_temperature=float(current["apparent_temperature"]),
            relative_humidity=float(current["relative_humidity_2m"]),
            weather_code=weather_code,
            weather_description=describe_weather_code(weather_code),
            precipitation=float(current["precipitation"]),
            cloud_cover=float(current["cloud_cover"]),
            pressure=float(current["pressure_msl"]),
            wind_speed=float(current["wind_speed_10m"]),
            wind_direction=float(current["wind_direction_10m"]),
            uv_index=float(uv_raw) if uv_raw is not None else None,
        )
    except (KeyError, TypeError, ValueError) as exc:
        raise InvalidExternalResponseError(
            "Current weather block is missing required fields."
        ) from exc


def _parse_daily_forecast(payload: dict) -> list[DailyForecastItem]:
    """Parse 5-day daily forecast block from an Open-Meteo response."""
    daily = payload.get("daily")
    if not isinstance(daily, dict):
        raise InvalidExternalResponseError("Missing 'daily' forecast data in response.")

    required_keys = (
        "time",
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "sunrise",
        "sunset",
    )
    for key in required_keys:
        if not isinstance(daily.get(key), list):
            raise InvalidExternalResponseError(
                f"Daily forecast is missing list field '{key}'."
            )

    dates = daily["time"]
    codes = daily["weather_code"]
    temp_max = daily["temperature_2m_max"]
    temp_min = daily["temperature_2m_min"]
    sunrises = daily["sunrise"]
    sunsets = daily["sunset"]
    uv_max = daily.get("uv_index_max") or [None] * len(dates)
    precip_prob = daily.get("precipitation_probability_max") or [None] * len(dates)

    lengths = {len(dates), len(codes), len(temp_max), len(temp_min), len(sunrises), len(sunsets)}
    if len(lengths) != 1 or not dates:
        raise InvalidExternalResponseError("Daily forecast arrays are empty or mismatched.")

    items: list[DailyForecastItem] = []
    for idx in range(min(5, len(dates))):
        try:
            code = int(codes[idx])
            uv_val = uv_max[idx] if idx < len(uv_max) else None
            precip_val = precip_prob[idx] if idx < len(precip_prob) else None
            items.append(
                DailyForecastItem(
                    date=str(dates[idx]),
                    weather_code=code,
                    weather_description=describe_weather_code(code),
                    temperature_max=float(temp_max[idx]),
                    temperature_min=float(temp_min[idx]),
                    sunrise=str(sunrises[idx]),
                    sunset=str(sunsets[idx]),
                    uv_index_max=float(uv_val) if uv_val is not None else None,
                    precipitation_probability_max=(
                        float(precip_val) if precip_val is not None else None
                    ),
                )
            )
        except (TypeError, ValueError) as exc:
            raise InvalidExternalResponseError(
                "Daily forecast contains invalid field values."
            ) from exc

    return items


async def get_current_weather(
    latitude: float,
    longitude: float,
    client: httpx.AsyncClient | None = None,
) -> CurrentWeatherResponse:
    """Fetch and parse current weather conditions for the given coordinates."""
    payload = await _fetch_open_meteo_weather(latitude, longitude, client=client)
    current = _parse_current_weather(payload)
    return CurrentWeatherResponse(
        latitude=float(payload.get("latitude", latitude)),
        longitude=float(payload.get("longitude", longitude)),
        timezone=str(payload.get("timezone", "UTC")),
        current=current,
    )


async def get_weather_forecast(
    latitude: float,
    longitude: float,
    client: httpx.AsyncClient | None = None,
) -> WeatherForecastResponse:
    """Fetch and parse 5-day daily forecast for the given coordinates."""
    payload = await _fetch_open_meteo_weather(latitude, longitude, client=client)
    daily = _parse_daily_forecast(payload)
    return WeatherForecastResponse(
        latitude=float(payload.get("latitude", latitude)),
        longitude=float(payload.get("longitude", longitude)),
        timezone=str(payload.get("timezone", "UTC")),
        daily=daily,
    )
