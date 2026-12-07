"""Structured application logging without leaking secrets."""

import logging


def configure_logging(app_env: str = "development") -> logging.Logger:
    """Configure root application logger."""
    level = logging.DEBUG if app_env == "development" else logging.INFO
    logging.basicConfig(
        level=level,
        format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
    )
    # Silence overly verbose third-party transport loggers
    logging.getLogger("httpx").setLevel(logging.WARNING)
    logging.getLogger("httpcore").setLevel(logging.WARNING)
    return logging.getLogger("weather_intelligence")
