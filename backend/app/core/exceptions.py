"""Domain and external-service exceptions for the Weather Intelligence Platform."""


class WeatherServiceError(Exception):
    """Base exception for weather and geocoding service errors."""

    def __init__(self, message: str, status_code: int = 500) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


class InvalidQueryError(WeatherServiceError):
    """Raised when a user query parameter is empty or invalid."""

    def __init__(self, message: str = "Query parameter must not be empty.") -> None:
        super().__init__(message, status_code=400)


class LocationNotFoundError(WeatherServiceError):
    """Raised when geocoding yields no matching locations."""

    def __init__(self, message: str = "No matching locations found.") -> None:
        super().__init__(message, status_code=404)


class ExternalAPITimeoutError(WeatherServiceError):
    """Raised when an upstream weather/geocoding API times out."""

    def __init__(self, message: str = "Upstream weather service timed out.") -> None:
        super().__init__(message, status_code=504)


class ExternalAPIUnavailableError(WeatherServiceError):
    """Raised when an upstream weather/geocoding API cannot be reached or returns 5xx."""

    def __init__(self, message: str = "Upstream weather service is unavailable.") -> None:
        super().__init__(message, status_code=503)


class InvalidExternalResponseError(WeatherServiceError):
    """Raised when an upstream API returns malformed or unexpected data."""

    def __init__(self, message: str = "Invalid response received from upstream weather service.") -> None:
        super().__init__(message, status_code=502)
