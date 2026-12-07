"""FastAPI application entrypoint."""

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.weather import router as weather_router
from app.core.config import settings
from app.core.logging_config import configure_logging
from app.core.rate_limit import RateLimitMiddleware

logger = configure_logging(settings.app_env)

app = FastAPI(
    title="Weather Intelligence Platform API",
    description=(
        "Production-oriented Weather Intelligence API integrating Open-Meteo "
        "(forecast, geocoding, historical, air quality), YouTube Data API v3, "
        "PostgreSQL persistence, and multi-format report exports."
    ),
    version="0.2.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
app.add_middleware(
    RateLimitMiddleware,
    requests_per_minute=settings.rate_limit_per_minute,
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """Return a clean 500 JSON response without leaking stack traces or secrets."""
    logger.error("Unhandled error on %s %s: %s", request.method, request.url.path, type(exc).__name__)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal error occurred."},
    )


app.include_router(weather_router, prefix="/api")


@app.get("/health", tags=["health"])
def health_check() -> dict[str, str]:
    """Return basic service health status."""
    return {
        "status": "ok",
        "environment": settings.app_env,
    }
