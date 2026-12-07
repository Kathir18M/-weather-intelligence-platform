import type {
  AirQualityResponse,
  CurrentWeatherResponse,
  HistoricalWeatherResponse,
  LocationSearchResponse,
  PaginatedWeatherRecords,
  TemperatureUnit,
  WeatherForecastResponse,
  WeatherIntelligenceResponse,
  WeatherRecord,
  WeatherRecordCreatePayload,
  WeatherRecordUpdatePayload,
  YouTubeRecommendationsResponse,
} from "@/types/weather";

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api"
).replace(/\/+$/, "");

export class WeatherApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "WeatherApiError";
    this.status = status;
  }
}

export function convertTemp(celsius: number, unit: TemperatureUnit): number {
  if (unit === "F") {
    return (celsius * 9) / 5 + 32;
  }
  return celsius;
}

export function formatTemp(celsius: number, unit: TemperatureUnit): string {
  return `${Math.round(convertTemp(celsius, unit))}°${unit}`;
}

async function requestJson<T>(
  path: string,
  options: {
    method?: string;
    params?: Record<string, string | number | undefined>;
    body?: unknown;
    signal?: AbortSignal;
  } = {}
): Promise<T> {
  const { method = "GET", params = {}, body, signal } = options;
  const url = new URL(`${API_BASE_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new WeatherApiError(
      "Unable to reach the weather API server. Ensure the backend is running.",
      0
    );
  }

  if (!response.ok) {
    let detail = `Request failed with status ${response.status}`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody?.detail) {
        detail = errBody.detail;
      }
    } catch {
      // Ignore non-JSON error responses
    }
    throw new WeatherApiError(detail, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export async function searchLocations(
  location: string,
  signal?: AbortSignal
): Promise<LocationSearchResponse> {
  return requestJson<LocationSearchResponse>("/weather/search", {
    params: { location },
    signal,
  });
}

export async function getCurrentWeather(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<CurrentWeatherResponse> {
  return requestJson<CurrentWeatherResponse>("/weather/current", {
    params: { latitude, longitude },
    signal,
  });
}

export async function getWeatherForecast(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<WeatherForecastResponse> {
  return requestJson<WeatherForecastResponse>("/weather/forecast", {
    params: { latitude, longitude },
    signal,
  });
}

export async function getAirQuality(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<AirQualityResponse> {
  return requestJson<AirQualityResponse>("/weather/air-quality", {
    params: { latitude, longitude },
    signal,
  });
}

export async function getHistoricalWeather(
  latitude: number,
  longitude: number,
  startDate: string,
  endDate: string,
  signal?: AbortSignal
): Promise<HistoricalWeatherResponse> {
  return requestJson<HistoricalWeatherResponse>("/weather/historical", {
    params: {
      latitude,
      longitude,
      start_date: startDate,
      end_date: endDate,
    },
    signal,
  });
}

export async function getWeatherIntelligence(
  latitude: number,
  longitude: number,
  signal?: AbortSignal
): Promise<WeatherIntelligenceResponse> {
  return requestJson<WeatherIntelligenceResponse>("/weather/intelligence", {
    params: { latitude, longitude },
    signal,
  });
}

export async function getYouTubeRecommendations(
  condition: string,
  location?: string,
  signal?: AbortSignal
): Promise<YouTubeRecommendationsResponse> {
  return requestJson<YouTubeRecommendationsResponse>("/weather/videos", {
    params: { condition, location, max_results: 4 },
    signal,
  });
}

export async function createWeatherRecord(
  payload: WeatherRecordCreatePayload
): Promise<WeatherRecord> {
  return requestJson<WeatherRecord>("/weather/records", {
    method: "POST",
    body: payload,
  });
}

export async function listWeatherRecords(params: {
  page?: number;
  page_size?: number;
  sort_by?: string;
  sort_order?: string;
  location_name?: string;
} = {}): Promise<PaginatedWeatherRecords> {
  return requestJson<PaginatedWeatherRecords>("/weather/records", { params });
}

export async function updateWeatherRecord(
  id: number,
  payload: WeatherRecordUpdatePayload
): Promise<WeatherRecord> {
  return requestJson<WeatherRecord>(`/weather/records/${id}`, {
    method: "PUT",
    body: payload,
  });
}

export async function deleteWeatherRecord(id: number): Promise<void> {
  return requestJson<void>(`/weather/records/${id}`, {
    method: "DELETE",
  });
}

export function getExportUrl(
  format: "json" | "csv" | "xml" | "pdf" | "markdown",
  filters: {
    location_name?: string;
    start_date?: string;
    end_date?: string;
  } = {}
): string {
  const url = new URL(`${API_BASE_URL}/weather/export/${format}`);
  if (filters.location_name?.trim()) {
    url.searchParams.set("location_name", filters.location_name.trim());
  }
  if (filters.start_date) {
    url.searchParams.set("start_date", filters.start_date);
  }
  if (filters.end_date) {
    url.searchParams.set("end_date", filters.end_date);
  }
  return url.toString();
}
