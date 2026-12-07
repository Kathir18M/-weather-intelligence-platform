"""YouTube Data API v3 integration for weather-related video recommendations."""

import httpx

from app.core.config import settings
from app.schemas.weather import YouTubeRecommendationsResponse, YouTubeVideoItem

YOUTUBE_SEARCH_URL = "https://www.googleapis.com/youtube/v3/search"
DEFAULT_TIMEOUT_SECONDS = 10.0


def build_weather_video_query(condition: str, location: str | None = None) -> str:
    """Derive a relevant educational/safety YouTube search query from weather condition."""
    normalized = condition.lower()
    if "rain" in normalized or "drizzle" in normalized or "shower" in normalized:
        topic = "rainy day safety and indoor activities"
    elif "thunder" in normalized:
        topic = "thunderstorm weather safety tips"
    elif "snow" in normalized:
        topic = "winter snow weather preparedness"
    elif "clear" in normalized or "sun" in normalized:
        topic = "outdoor travel and sun safety tips"
    elif "fog" in normalized:
        topic = "fog driving safety tips"
    else:
        topic = "weather forecast science explained"

    if location:
        return f"{topic} {location}".strip()
    return topic


async def get_youtube_recommendations(
    condition: str = "weather",
    location: str | None = None,
    max_results: int = 4,
    client: httpx.AsyncClient | None = None,
) -> YouTubeRecommendationsResponse:
    """Fetch real YouTube videos when YOUTUBE_API_KEY is configured; never fabricate."""
    query = build_weather_video_query(condition=condition, location=location)
    api_key = settings.youtube_api_key.strip()

    if not api_key:
        return YouTubeRecommendationsResponse(
            available=False,
            query=query,
            message=(
                "YouTube Data API key is not configured. Set YOUTUBE_API_KEY in "
                "backend/.env to enable live weather video recommendations."
            ),
            videos=[],
        )

    params = {
        "part": "snippet",
        "q": query,
        "type": "video",
        "maxResults": max(1, min(max_results, 6)),
        "safeSearch": "strict",
        "key": api_key,
    }

    owns_client = client is None
    http_client = client or httpx.AsyncClient(timeout=DEFAULT_TIMEOUT_SECONDS)

    try:
        response = await http_client.get(YOUTUBE_SEARCH_URL, params=params)
    except httpx.TimeoutException:
        return YouTubeRecommendationsResponse(
            available=False,
            query=query,
            message="YouTube Data API request timed out. Please try again later.",
            videos=[],
        )
    except httpx.RequestError:
        return YouTubeRecommendationsResponse(
            available=False,
            query=query,
            message="Unable to reach YouTube Data API right now.",
            videos=[],
        )
    finally:
        if owns_client:
            await http_client.aclose()

    if response.status_code == 403:
        return YouTubeRecommendationsResponse(
            available=False,
            query=query,
            message="YouTube Data API quota exceeded or API key is restricted.",
            videos=[],
        )
    if response.status_code != 200:
        return YouTubeRecommendationsResponse(
            available=False,
            query=query,
            message=f"YouTube Data API returned status {response.status_code}.",
            videos=[],
        )

    try:
        payload = response.json()
        items = payload.get("items", [])
    except ValueError:
        return YouTubeRecommendationsResponse(
            available=False,
            query=query,
            message="Invalid JSON received from YouTube Data API.",
            videos=[],
        )

    videos: list[YouTubeVideoItem] = []
    for item in items:
        video_id = (item.get("id") or {}).get("videoId")
        snippet = item.get("snippet") or {}
        if not video_id:
            continue
        thumbnails = snippet.get("thumbnails") or {}
        thumb = (
            (thumbnails.get("medium") or {}).get("url")
            or (thumbnails.get("default") or {}).get("url")
        )
        videos.append(
            YouTubeVideoItem(
                video_id=video_id,
                title=str(snippet.get("title", "Untitled video")),
                channel_title=str(snippet.get("channelTitle", "Unknown channel")),
                description=str(snippet.get("description", "")),
                thumbnail_url=thumb,
                published_at=snippet.get("publishedAt"),
                url=f"https://www.youtube.com/watch?v={video_id}",
            )
        )

    return YouTubeRecommendationsResponse(
        available=True,
        query=query,
        message=None if videos else "No matching YouTube videos were returned.",
        videos=videos,
    )
