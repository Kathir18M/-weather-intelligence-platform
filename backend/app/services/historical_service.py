"""Async Open-Meteo Historical Weather API service."""

from datetime import date, timedelta

import httpx

from app.core.exceptions import (
    ExternalAPITimeoutError,
    ExternalAPIUnavailableError,
    InvalidExternalResponseError,
    InvalidQueryError,
)
from app.schemas.weather import (
    HistoricalDailyItem,
    HistoricalSummary,
    HistoricalWeatherResponse,
)
from app.services.weather_codes import describe_weather_code

OPEN_METEO_ARCHIVE_URL = "https://archive-api.open-meteo.com/v1/archive"
DEFAULT_TIMEOUT_SECONDS = 12.0
MIN_ARCHIVE_DATE = date(1940, 1, 1)
MAX_RANGE_DAYS = 90

HISTORICAL_DAILY_VARIABLES = ",".join(
    [
        "weather_code",
        "temperature_2m_max",
        "temperature_2m_min",
        "temperature_2m_mean",
        "precipitation_sum",
        "wind_speed_10m_max",
    ]
)


def validate_historical_date_range(start_date: date, end_date: date) -> None:
    """Validate historical archive date bounds against Open-Meteo archive rules."""
    if start_date > end_date:
        raise InvalidQueryError("start_date must be on or before end_date.")

    if start_date < MIN_ARCHIVE_DATE:
        raise InvalidQueryError(
            f"Historical archive data starts from {MIN_ARCHIVE_DATE.isoformat()}."
        )

    latest_supported = date.today() - timedelta(days=2)
    if end_date > latest_supported:
        raise InvalidQueryError(
            f"Historical archive data is only available up to {latest_supported.isoformat()} "
            "(Open-Meteo archive has a ~2-day delay; use Forecast for current/future dates)."
        )

    if (end_date - start_date).days > MAX_RANGE_DAYS:
        raise InvalidQueryError(
            f"Historical date range cannot exceed {MAX_RANGE_DAYS} days per query."
        )


def _opt_float_at(values: list, idx: int) -> float | None:
    if idx >= len(values) or values[idx] is None:
        return None
    return float(values[idx])


async def get_historical_weather(
    latitude: float,
    longitude: float,
    start_date: date,
    end_date: date,
    client: httpx.AsyncClient | None = None,
) -> HistoricalWeatherResponse:
    """Fetch historical daily weather observations from Open-Meteo Archive API."""
    validate_historical_date_range(start_date, end_date)

    params = {
        "latitude": latitude,
        "longitude": longitude,
        "start_date": start_date.isoformat(),
        "end_date": end_date.isoformat(),
        "daily": HISTORICAL_DAILY_VARIABLES,
        "timezone": "auto",
    }

    owns_client = client is None
    http_client = client or httpx.AsyncClient(timeout=DEFAULT_TIMEOUT_SECONDS)

    try:
        response = await http_client.get(OPEN_METEO_ARCHIVE_URL, params=params)
    except httpx.TimeoutException as exc:
        raise ExternalAPITimeoutError("Historical weather request timed out.") from exc
    except httpx.RequestError as exc:
        raise ExternalAPIUnavailableError(
            "Historical weather service is currently unavailable."
        ) from exc
    finally:
        if owns_client:
            await http_client.aclose()

    if response.status_code >= 500:
        raise ExternalAPIUnavailableError(
            f"Historical weather service returned server error ({response.status_code})."
        )
    if response.status_code != 200:
        raise InvalidExternalResponseError(
            f"Historical weather service returned unexpected status ({response.status_code})."
        )

    try:
        payload = response.json()
    except ValueError as exc:
        raise InvalidExternalResponseError(
            "Historical weather service returned invalid JSON."
        ) from exc

    daily = payload.get("daily") if isinstance(payload, dict) else None
    if not isinstance(daily, dict) or not isinstance(daily.get("time"), list):
        raise InvalidExternalResponseError(
            "Missing 'daily' historical weather data in response."
        )

    dates = daily["time"]
    if not dates:
        raise InvalidExternalResponseError("Historical weather response has no dates.")

    codes = daily.get("weather_code") or []
    t_max = daily.get("temperature_2m_max") or []
    t_min = daily.get("temperature_2m_min") or []
    t_mean = daily.get("temperature_2m_mean") or []
    precip = daily.get("precipitation_sum") or []
    wind = daily.get("wind_speed_10m_max") or []

    items: list[HistoricalDailyItem] = []
    mean_temps: list[float] = []
    max_temps: list[float] = []
    min_temps: list[float] = []
    precips: list[float] = []
    winds: list[float] = []

    try:
        for idx, day_str in enumerate(dates):
            code_raw = codes[idx] if idx < len(codes) else None
            code = int(code_raw) if code_raw is not None else None
            tmax_v = _opt_float_at(t_max, idx)
            tmin_v = _opt_float_at(t_min, idx)
            tmean_v = _opt_float_at(t_mean, idx)
            precip_v = _opt_float_at(precip, idx)
            wind_v = _opt_float_at(wind, idx)

            if tmean_v is not None:
                mean_temps.append(tmean_v)
            if tmax_v is not None:
                max_temps.append(tmax_v)
            if tmin_v is not None:
                min_temps.append(tmin_v)
            if precip_v is not None:
                precips.append(precip_v)
            if wind_v is not None:
                winds.append(wind_v)

            items.append(
                HistoricalDailyItem(
                    date=str(day_str),
                    weather_code=code,
                    weather_description=(
                        describe_weather_code(code) if code is not None else "Unavailable"
                    ),
                    temperature_max=tmax_v,
                    temperature_min=tmin_v,
                    temperature_mean=tmean_v,
                    precipitation_sum=precip_v,
                    wind_speed_max=wind_v,
                )
            )
    except (TypeError, ValueError) as exc:
        raise InvalidExternalResponseError(
            "Historical weather response contains invalid field values."
        ) from exc

    summary = HistoricalSummary(
        days_count=len(items),
        average_temperature=(
            round(sum(mean_temps) / len(mean_temps), 2) if mean_temps else None
        ),
        max_temperature=max(max_temps) if max_temps else None,
        min_temperature=min(min_temps) if min_temps else None,
        total_precipitation=round(sum(precips), 2) if precips else None,
        max_wind_speed=max(winds) if winds else None,
    )

    return HistoricalWeatherResponse(
        latitude=float(payload.get("latitude", latitude)),
        longitude=float(payload.get("longitude", longitude)),
        timezone=str(payload.get("timezone", "UTC")),
        start_date=start_date,
        end_date=end_date,
        daily=items,
        summary=summary,
    )
