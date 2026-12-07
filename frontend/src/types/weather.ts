export type TemperatureUnit = "C" | "F";

export interface LocationResult {
  name: string;
  country: string | null;
  administrative_region: string | null;
  latitude: number;
  longitude: number;
}

export interface LocationSearchResponse {
  query: string;
  results: LocationResult[];
}

export interface CurrentWeather {
  time: string;
  temperature: number;
  apparent_temperature: number;
  relative_humidity: number;
  weather_code: number;
  weather_description: string;
  precipitation: number;
  cloud_cover: number;
  pressure: number;
  wind_speed: number;
  wind_direction: number;
  uv_index: number | null;
}

export interface CurrentWeatherResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  current: CurrentWeather;
}

export interface DailyForecastItem {
  date: string;
  weather_code: number;
  weather_description: string;
  temperature_max: number;
  temperature_min: number;
  sunrise: string;
  sunset: string;
  uv_index_max: number | null;
  precipitation_probability_max: number | null;
}

export interface WeatherForecastResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  daily: DailyForecastItem[];
}

export interface AirQualityData {
  time: string;
  european_aqi: number | null;
  us_aqi: number | null;
  pm2_5: number | null;
  pm10: number | null;
  carbon_monoxide: number | null;
  nitrogen_dioxide: number | null;
  ozone: number | null;
  category: string;
  health_guidance: string;
}

export interface AirQualityResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  air_quality: AirQualityData;
}

export interface HistoricalDailyItem {
  date: string;
  weather_code: number | null;
  weather_description: string;
  temperature_max: number | null;
  temperature_min: number | null;
  temperature_mean: number | null;
  precipitation_sum: number | null;
  wind_speed_max: number | null;
}

export interface HistoricalSummary {
  days_count: number;
  average_temperature: number | null;
  max_temperature: number | null;
  min_temperature: number | null;
  total_precipitation: number | null;
  max_wind_speed: number | null;
}

export interface HistoricalWeatherResponse {
  latitude: number;
  longitude: number;
  timezone: string;
  start_date: string;
  end_date: string;
  daily: HistoricalDailyItem[];
  summary: HistoricalSummary;
}

export type SeverityLevel = "low" | "moderate" | "high" | "critical";

export interface IntelligenceRecommendation {
  id: string;
  category: string;
  severity: SeverityLevel;
  title: string;
  recommendation: string;
  trigger_measurement: string;
}

export interface WeatherIntelligenceResponse {
  is_rule_based: boolean;
  methodology_note: string;
  recommendations: IntelligenceRecommendation[];
}

export interface YouTubeVideoItem {
  video_id: string;
  title: string;
  channel_title: string;
  description: string;
  thumbnail_url: string | null;
  published_at: string | null;
  url: string;
}

export interface YouTubeRecommendationsResponse {
  available: boolean;
  query: string;
  message: string | null;
  videos: YouTubeVideoItem[];
}

export interface WeatherRecord {
  id: number;
  location_name: string;
  country: string | null;
  latitude: number;
  longitude: number;
  start_date: string;
  end_date: string;
  weather_data: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface WeatherRecordCreatePayload {
  location_name: string;
  country?: string | null;
  latitude: number;
  longitude: number;
  start_date: string;
  end_date: string;
  weather_data: Record<string, unknown>;
}

export interface WeatherRecordUpdatePayload {
  location_name?: string;
  country?: string | null;
  start_date?: string;
  end_date?: string;
}

export interface PaginatedWeatherRecords {
  items: WeatherRecord[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface SelectedLocation {
  label: string;
  country?: string | null;
  subtitle?: string;
  latitude: number;
  longitude: number;
}
