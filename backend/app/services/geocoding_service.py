"""Async Open-Meteo geocoding service."""

import httpx

from app.core.exceptions import (
    ExternalAPITimeoutError,
    ExternalAPIUnavailableError,
    InvalidExternalResponseError,
    InvalidQueryError,
    LocationNotFoundError,
)
from app.schemas.weather import LocationResult, LocationSearchResponse

OPEN_METEO_GEOCODING_URL = "https://geocoding-api.open-meteo.com/v1/search"
DEFAULT_TIMEOUT_SECONDS = 10.0


async def search_locations(
    location: str,
    client: httpx.AsyncClient | None = None,
) -> LocationSearchResponse:
    """Search for up to five matching locations via Open-Meteo Geocoding API."""
    query = location.strip()
    if not query:
        raise InvalidQueryError("Location search query cannot be empty.")

    params = {
        "name": query,
        "count": 5,
        "language": "en",
        "format": "json",
    }

    owns_client = client is None
    http_client = client or httpx.AsyncClient(timeout=DEFAULT_TIMEOUT_SECONDS)

    try:
        response = await http_client.get(OPEN_METEO_GEOCODING_URL, params=params)
    except httpx.TimeoutException as exc:
        raise ExternalAPITimeoutError("Geocoding service request timed out.") from exc
    except httpx.RequestError as exc:
        raise ExternalAPIUnavailableError("Geocoding service is currently unavailable.") from exc
    finally:
        if owns_client:
            await http_client.aclose()

    if response.status_code >= 500:
        raise ExternalAPIUnavailableError(
            f"Geocoding service returned server error ({response.status_code})."
        )
    if response.status_code != 200:
        raise InvalidExternalResponseError(
            f"Geocoding service returned unexpected status ({response.status_code})."
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise InvalidExternalResponseError("Geocoding service returned invalid JSON.") from exc

    if not isinstance(payload, dict):
        raise InvalidExternalResponseError("Geocoding service returned an unexpected payload.")

    raw_results = payload.get("results")
    if not raw_results:
        raise LocationNotFoundError(f"No matching locations found for '{query}'.")

    if not isinstance(raw_results, list):
        raise InvalidExternalResponseError("Geocoding results field must be a list.")

    locations: list[LocationResult] = []
    for item in raw_results[:5]:
        if not isinstance(item, dict):
            raise InvalidExternalResponseError("Invalid location entry in geocoding response.")
        try:
            locations.append(
                LocationResult(
                    name=str(item["name"]),
                    country=item.get("country"),
                    administrative_region=item.get("admin1") or item.get("admin2"),
                    latitude=float(item["latitude"]),
                    longitude=float(item["longitude"]),
                )
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise InvalidExternalResponseError(
                "Geocoding response is missing required location fields."
            ) from exc

    return LocationSearchResponse(query=query, results=locations)
