"""Async Open-Meteo Air Quality API service."""

import httpx

from app.core.exceptions import (
    ExternalAPITimeoutError,
    ExternalAPIUnavailableError,
    InvalidExternalResponseError,
)
from app.schemas.weather import AirQualityData, AirQualityResponse

OPEN_METEO_AIR_QUALITY_URL = "https://air-quality-api.open-meteo.com/v1/air-quality"
DEFAULT_TIMEOUT_SECONDS = 10.0

AIR_QUALITY_VARIABLES = ",".join(
    [
        "european_aqi",
        "us_aqi",
        "pm2_5",
        "pm10",
        "carbon_monoxide",
        "nitrogen_dioxide",
        "ozone",
    ]
)


def _categorize_us_aqi(us_aqi: float | None, eu_aqi: float | None) -> tuple[str, str]:
    """Return human-readable AQI category and guidance without fabricating metrics."""
    if us_aqi is not None:
        if us_aqi <= 50:
            return ("Good", "Air quality is satisfactory with minimal health risk.")
        if us_aqi <= 100:
            return (
                "Moderate",
                "Air quality is acceptable; unusually sensitive individuals should monitor symptoms.",
            )
        if us_aqi <= 150:
            return (
                "Unhealthy for Sensitive Groups",
                "Sensitive groups should reduce prolonged or heavy outdoor exertion.",
            )
        if us_aqi <= 200:
            return (
                "Unhealthy",
                "Everyone may begin to experience health effects; limit prolonged outdoor activity.",
            )
        if us_aqi <= 300:
            return (
                "Very Unhealthy",
                "Health alert: avoid prolonged outdoor exertion and keep windows closed.",
            )
        return (
            "Hazardous",
            "Emergency conditions: remain indoors and avoid outdoor physical activity.",
        )

    if eu_aqi is not None:
        if eu_aqi <= 20:
            return ("Good", "European AQI indicates good air quality.")
        if eu_aqi <= 40:
            return ("Fair", "European AQI indicates fair air quality.")
        if eu_aqi <= 60:
            return ("Moderate", "European AQI indicates moderate air quality.")
        if eu_aqi <= 80:
            return ("Poor", "Consider reducing intense outdoor activities.")
        return ("Very Poor", "Avoid strenuous outdoor exertion.")

    return ("Unavailable", "AQI index values are currently unavailable for this coordinate.")


def _opt_float(value: object) -> float | None:
    if value is None:
        return None
    return float(value)


async def get_air_quality(
    latitude: float,
    longitude: float,
    client: httpx.AsyncClient | None = None,
) -> AirQualityResponse:
    """Fetch current air quality metrics from Open-Meteo Air Quality API."""
    params = {
        "latitude": latitude,
        "longitude": longitude,
        "current": AIR_QUALITY_VARIABLES,
        "timezone": "auto",
    }

    owns_client = client is None
    http_client = client or httpx.AsyncClient(timeout=DEFAULT_TIMEOUT_SECONDS)

    try:
        response = await http_client.get(OPEN_METEO_AIR_QUALITY_URL, params=params)
    except httpx.TimeoutException as exc:
        raise ExternalAPITimeoutError("Air quality service request timed out.") from exc
    except httpx.RequestError as exc:
        raise ExternalAPIUnavailableError(
            "Air quality service is currently unavailable."
        ) from exc
    finally:
        if owns_client:
            await http_client.aclose()

    if response.status_code >= 500:
        raise ExternalAPIUnavailableError(
            f"Air quality service returned server error ({response.status_code})."
        )
    if response.status_code != 200:
        raise InvalidExternalResponseError(
            f"Air quality service returned unexpected status ({response.status_code})."
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise InvalidExternalResponseError(
            "Air quality service returned invalid JSON."
        ) from exc

    if not isinstance(payload, dict) or not isinstance(payload.get("current"), dict):
        raise InvalidExternalResponseError(
            "Missing 'current' air quality data in response."
        )

    current = payload["current"]
    try:
        us_aqi = _opt_float(current.get("us_aqi"))
        eu_aqi = _opt_float(current.get("european_aqi"))
        category, guidance = _categorize_us_aqi(us_aqi, eu_aqi)

        air_quality = AirQualityData(
            time=str(current.get("time", "")),
            european_aqi=eu_aqi,
            us_aqi=us_aqi,
            pm2_5=_opt_float(current.get("pm2_5")),
            pm10=_opt_float(current.get("pm10")),
            carbon_monoxide=_opt_float(current.get("carbon_monoxide")),
            nitrogen_dioxide=_opt_float(current.get("nitrogen_dioxide")),
            ozone=_opt_float(current.get("ozone")),
            category=category,
            health_guidance=guidance,
        )
    except (TypeError, ValueError) as exc:
        raise InvalidExternalResponseError(
            "Air quality response contains invalid numeric fields."
        ) from exc

    return AirQualityResponse(
        latitude=float(payload.get("latitude", latitude)),
        longitude=float(payload.get("longitude", longitude)),
        timezone=str(payload.get("timezone", "UTC")),
        air_quality=air_quality,
    )
