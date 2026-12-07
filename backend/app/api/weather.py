"""Weather, air quality, historical, intelligence, YouTube, CRUD, and export API routes."""

import asyncio
from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.core.exceptions import WeatherServiceError
from app.database.session import get_db
from app.schemas.weather import (
    AirQualityResponse,
    CurrentWeatherResponse,
    HistoricalWeatherResponse,
    LocationSearchResponse,
    PaginatedWeatherRecords,
    WeatherForecastResponse,
    WeatherIntelligenceResponse,
    WeatherRecordCreate,
    WeatherRecordOut,
    WeatherRecordUpdate,
    YouTubeRecommendationsResponse,
)
from app.services.air_quality_service import get_air_quality
from app.services.export_service import (
    export_records_csv,
    export_records_json,
    export_records_markdown,
    export_records_pdf,
    export_records_xml,
    fetch_records_for_export,
)
from app.services.geocoding_service import search_locations
from app.services.historical_service import get_historical_weather
from app.services.intelligence_service import analyze_weather_intelligence
from app.services.record_service import (
    create_weather_record,
    delete_weather_record,
    get_weather_record_by_id,
    list_weather_records,
    update_weather_record,
)
from app.services.weather_service import get_current_weather, get_weather_forecast
from app.services.youtube_service import get_youtube_recommendations

router = APIRouter(prefix="/weather", tags=["weather"])


@router.get("/search", response_model=LocationSearchResponse)
async def search_weather_locations(
    location: str = Query(..., description="City, town, landmark, or postal code"),
) -> LocationSearchResponse:
    """Search up to five matching locations by name."""
    try:
        return await search_locations(location)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/current", response_model=CurrentWeatherResponse)
async def fetch_current_weather(
    latitude: float = Query(..., ge=-90, le=90, description="Latitude (-90 to 90)"),
    longitude: float = Query(..., ge=-180, le=180, description="Longitude (-180 to 180)"),
) -> CurrentWeatherResponse:
    """Fetch current weather conditions for the specified coordinates."""
    try:
        return await get_current_weather(latitude=latitude, longitude=longitude)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/forecast", response_model=WeatherForecastResponse)
async def fetch_weather_forecast(
    latitude: float = Query(..., ge=-90, le=90, description="Latitude (-90 to 90)"),
    longitude: float = Query(..., ge=-180, le=180, description="Longitude (-180 to 180)"),
) -> WeatherForecastResponse:
    """Fetch 5-day daily weather forecast for the specified coordinates."""
    try:
        return await get_weather_forecast(latitude=latitude, longitude=longitude)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/air-quality", response_model=AirQualityResponse)
async def fetch_air_quality(
    latitude: float = Query(..., ge=-90, le=90, description="Latitude (-90 to 90)"),
    longitude: float = Query(..., ge=-180, le=180, description="Longitude (-180 to 180)"),
) -> AirQualityResponse:
    """Fetch current air quality and pollutant metrics."""
    try:
        return await get_air_quality(latitude=latitude, longitude=longitude)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/historical", response_model=HistoricalWeatherResponse)
async def fetch_historical_weather(
    latitude: float = Query(..., ge=-90, le=90, description="Latitude (-90 to 90)"),
    longitude: float = Query(..., ge=-180, le=180, description="Longitude (-180 to 180)"),
    start_date: date = Query(..., description="Historical start date (YYYY-MM-DD)"),
    end_date: date = Query(..., description="Historical end date (YYYY-MM-DD)"),
) -> HistoricalWeatherResponse:
    """Fetch historical weather archive data for a validated past date range."""
    try:
        return await get_historical_weather(
            latitude=latitude,
            longitude=longitude,
            start_date=start_date,
            end_date=end_date,
        )
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/intelligence", response_model=WeatherIntelligenceResponse)
async def fetch_weather_intelligence(
    latitude: float = Query(..., ge=-90, le=90, description="Latitude (-90 to 90)"),
    longitude: float = Query(..., ge=-180, le=180, description="Longitude (-180 to 180)"),
) -> WeatherIntelligenceResponse:
    """Generate transparent rule-based recommendations from live weather & AQI data."""
    try:
        current_task = get_current_weather(latitude=latitude, longitude=longitude)
        forecast_task = get_weather_forecast(latitude=latitude, longitude=longitude)
        aq_task = get_air_quality(latitude=latitude, longitude=longitude)

        current_res, forecast_res, aq_res = await asyncio.gather(
            current_task,
            forecast_task,
            aq_task,
            return_exceptions=True,
        )

        if isinstance(current_res, WeatherServiceError):
            raise current_res
        if isinstance(current_res, Exception):
            raise HTTPException(
                status_code=502,
                detail="Failed to retrieve current weather for intelligence analysis.",
            ) from current_res

        daily_items = None if isinstance(forecast_res, Exception) else forecast_res.daily
        aq_data = None if isinstance(aq_res, Exception) else aq_res.air_quality

        return analyze_weather_intelligence(
            current=current_res.current,
            daily=daily_items,
            air_quality=aq_data,
        )
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/videos", response_model=YouTubeRecommendationsResponse)
async def fetch_weather_videos(
    condition: str = Query("weather", description="Current weather condition"),
    location: str | None = Query(None, description="Optional location name"),
    max_results: int = Query(4, ge=1, le=6, description="Max videos to return"),
) -> YouTubeRecommendationsResponse:
    """Fetch weather-related YouTube video recommendations when configured."""
    return await get_youtube_recommendations(
        condition=condition,
        location=location,
        max_results=max_results,
    )


@router.post(
    "/records",
    response_model=WeatherRecordOut,
    status_code=status.HTTP_201_CREATED,
)
def create_record(
    payload: WeatherRecordCreate,
    db: Session = Depends(get_db),
) -> WeatherRecordOut:
    """Save a weather search record to PostgreSQL."""
    try:
        record = create_weather_record(db, payload)
        return WeatherRecordOut.model_validate(record)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/records", response_model=PaginatedWeatherRecords)
def list_records(
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(10, ge=1, le=100, description="Items per page"),
    sort_by: str = Query("created_at", description="Sort field"),
    sort_order: str = Query("desc", description="Sort order: asc or desc"),
    location_name: str | None = Query(None, description="Filter by location name"),
    start_date: date | None = Query(None, description="Filter start_date >="),
    end_date: date | None = Query(None, description="Filter end_date <="),
    db: Session = Depends(get_db),
) -> PaginatedWeatherRecords:
    """List saved weather records with pagination and sorting."""
    try:
        return list_weather_records(
            db,
            page=page,
            page_size=page_size,
            sort_by=sort_by,
            sort_order=sort_order,
            location_name=location_name,
            start_date=start_date,
            end_date=end_date,
        )
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/records/{record_id}", response_model=WeatherRecordOut)
def get_record(
    record_id: int,
    db: Session = Depends(get_db),
) -> WeatherRecordOut:
    """Retrieve a single saved weather record by ID."""
    try:
        record = get_weather_record_by_id(db, record_id)
        return WeatherRecordOut.model_validate(record)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.put("/records/{record_id}", response_model=WeatherRecordOut)
def update_record(
    record_id: int,
    payload: WeatherRecordUpdate,
    db: Session = Depends(get_db),
) -> WeatherRecordOut:
    """Update an existing saved weather record."""
    try:
        record = update_weather_record(db, record_id, payload)
        return WeatherRecordOut.model_validate(record)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.delete("/records/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(
    record_id: int,
    db: Session = Depends(get_db),
) -> Response:
    """Delete a saved weather record by ID."""
    try:
        delete_weather_record(db, record_id)
        return Response(status_code=status.HTTP_204_NO_CONTENT)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc


@router.get("/export/json")
def export_json(
    location_name: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    db: Session = Depends(get_db),
) -> Response:
    """Export saved weather records as JSON."""
    try:
        records = fetch_records_for_export(db, location_name, start_date, end_date)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return Response(
        content=export_records_json(records),
        media_type="application/json",
        headers={"Content-Disposition": 'attachment; filename="weather-records.json"'},
    )


@router.get("/export/csv")
def export_csv(
    location_name: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    db: Session = Depends(get_db),
) -> Response:
    """Export saved weather records as CSV."""
    try:
        records = fetch_records_for_export(db, location_name, start_date, end_date)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return Response(
        content=export_records_csv(records),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="weather-records.csv"'},
    )


@router.get("/export/xml")
def export_xml(
    location_name: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    db: Session = Depends(get_db),
) -> Response:
    """Export saved weather records as XML."""
    try:
        records = fetch_records_for_export(db, location_name, start_date, end_date)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return Response(
        content=export_records_xml(records),
        media_type="application/xml",
        headers={"Content-Disposition": 'attachment; filename="weather-records.xml"'},
    )


@router.get("/export/markdown")
def export_markdown(
    location_name: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    db: Session = Depends(get_db),
) -> Response:
    """Export saved weather records as Markdown."""
    try:
        records = fetch_records_for_export(db, location_name, start_date, end_date)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return Response(
        content=export_records_markdown(records),
        media_type="text/markdown; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="weather-records.md"'},
    )


@router.get("/export/pdf")
def export_pdf(
    location_name: str | None = Query(None),
    start_date: date | None = Query(None),
    end_date: date | None = Query(None),
    db: Session = Depends(get_db),
) -> Response:
    """Export saved weather records as a formatted PDF report."""
    try:
        records = fetch_records_for_export(db, location_name, start_date, end_date)
    except WeatherServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc
    return Response(
        content=export_records_pdf(records),
        media_type="application/pdf",
        headers={"Content-Disposition": 'attachment; filename="weather-records.pdf"'},
    )
