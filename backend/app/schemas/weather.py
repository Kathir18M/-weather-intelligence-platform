"""Pydantic schemas for weather, air quality, historical, intelligence, YouTube, and CRUD."""

from datetime import date, datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field, model_validator


class LocationResult(BaseModel):
    """Single geocoded location returned from Open-Meteo geocoding."""

    name: str
    country: str | None = None
    administrative_region: str | None = None
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)


class LocationSearchResponse(BaseModel):
    """Response payload for location search."""

    query: str
    results: list[LocationResult]


class CurrentWeather(BaseModel):
    """Current weather conditions at a coordinate."""

    time: str
    temperature: float
    apparent_temperature: float
    relative_humidity: float
    weather_code: int
    weather_description: str
    precipitation: float
    cloud_cover: float
    pressure: float
    wind_speed: float
    wind_direction: float
    uv_index: float | None = None


class DailyForecastItem(BaseModel):
    """Single day in the 5-day weather forecast."""

    date: str
    weather_code: int
    weather_description: str
    temperature_max: float
    temperature_min: float
    sunrise: str
    sunset: str
    uv_index_max: float | None = None
    precipitation_probability_max: float | None = None


class CurrentWeatherResponse(BaseModel):
    """Response payload for GET /api/weather/current."""

    latitude: float
    longitude: float
    timezone: str
    current: CurrentWeather


class WeatherForecastResponse(BaseModel):
    """Response payload for GET /api/weather/forecast."""

    latitude: float
    longitude: float
    timezone: str
    daily: list[DailyForecastItem]


class AirQualityData(BaseModel):
    """Current air quality metrics from Open-Meteo Air Quality API."""

    time: str
    european_aqi: float | None = None
    us_aqi: float | None = None
    pm2_5: float | None = None
    pm10: float | None = None
    carbon_monoxide: float | None = None
    nitrogen_dioxide: float | None = None
    ozone: float | None = None
    category: str
    health_guidance: str


class AirQualityResponse(BaseModel):
    """Response payload for GET /api/weather/air-quality."""

    latitude: float
    longitude: float
    timezone: str
    air_quality: AirQualityData


class HistoricalDailyItem(BaseModel):
    """Single day of historical weather archive data."""

    date: str
    weather_code: int | None = None
    weather_description: str
    temperature_max: float | None = None
    temperature_min: float | None = None
    temperature_mean: float | None = None
    precipitation_sum: float | None = None
    wind_speed_max: float | None = None


class HistoricalSummary(BaseModel):
    """Aggregated summary statistics across the selected historical date range."""

    days_count: int
    average_temperature: float | None = None
    max_temperature: float | None = None
    min_temperature: float | None = None
    total_precipitation: float | None = None
    max_wind_speed: float | None = None


class HistoricalWeatherResponse(BaseModel):
    """Response payload for GET /api/weather/historical."""

    latitude: float
    longitude: float
    timezone: str
    start_date: date
    end_date: date
    daily: list[HistoricalDailyItem]
    summary: HistoricalSummary


SeverityLevel = Literal["low", "moderate", "high", "critical"]


class IntelligenceRecommendation(BaseModel):
    """Transparent rule-based weather recommendation."""

    id: str
    category: str
    severity: SeverityLevel
    title: str
    recommendation: str
    trigger_measurement: str


class WeatherIntelligenceResponse(BaseModel):
    """Rule-based weather & air quality intelligence analysis."""

    is_rule_based: bool = True
    methodology_note: str
    recommendations: list[IntelligenceRecommendation]


class YouTubeVideoItem(BaseModel):
    """Single YouTube video recommendation."""

    video_id: str
    title: str
    channel_title: str
    description: str
    thumbnail_url: str | None = None
    published_at: str | None = None
    url: str


class YouTubeRecommendationsResponse(BaseModel):
    """Response payload for GET /api/weather/videos."""

    available: bool
    query: str
    message: str | None = None
    videos: list[YouTubeVideoItem]


class WeatherRecordCreate(BaseModel):
    """Payload to create a saved weather record."""

    location_name: str = Field(..., min_length=1, max_length=200)
    country: str | None = Field(default=None, max_length=120)
    latitude: float = Field(..., ge=-90, le=90)
    longitude: float = Field(..., ge=-180, le=180)
    start_date: date
    end_date: date
    weather_data: dict[str, Any] = Field(default_factory=dict)

    @model_validator(mode="after")
    def validate_dates(self) -> "WeatherRecordCreate":
        if self.start_date > self.end_date:
            raise ValueError("start_date must be on or before end_date.")
        return self


class WeatherRecordUpdate(BaseModel):
    """Payload to update an existing saved weather record."""

    location_name: str | None = Field(default=None, min_length=1, max_length=200)
    country: str | None = Field(default=None, max_length=120)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    start_date: date | None = None
    end_date: date | None = None
    weather_data: dict[str, Any] | None = None


class WeatherRecordOut(BaseModel):
    """Serialized saved weather record."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    location_name: str
    country: str | None
    latitude: float
    longitude: float
    start_date: date
    end_date: date
    weather_data: dict[str, Any]
    created_at: datetime
    updated_at: datetime


class PaginatedWeatherRecords(BaseModel):
    """Paginated list of saved weather records."""

    items: list[WeatherRecordOut]
    total: int
    page: int
    page_size: int
    total_pages: int
