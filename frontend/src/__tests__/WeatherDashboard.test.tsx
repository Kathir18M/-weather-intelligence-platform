import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { WeatherDashboard } from "@/components/WeatherDashboard";
import * as weatherApi from "@/services/weatherApi";

vi.mock("@/services/weatherApi", async () => {
  const actual = await vi.importActual<typeof import("@/services/weatherApi")>(
    "@/services/weatherApi"
  );
  return {
    ...actual,
    searchLocations: vi.fn(),
    getCurrentWeather: vi.fn(),
    getWeatherForecast: vi.fn(),
    getAirQuality: vi.fn(),
    getWeatherIntelligence: vi.fn(),
    getYouTubeRecommendations: vi.fn(),
  };
});

describe("WeatherDashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders initial empty search state and navigation tabs", () => {
    render(<WeatherDashboard />);
    expect(
      screen.getByText(/Search a city or use your current location/i)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "5-Day Forecast" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Saved Locations" })).toBeInTheDocument();
  });

  it("searches location, loads weather, and switches °C/°F unit", async () => {
    vi.mocked(weatherApi.searchLocations).mockResolvedValueOnce({
      query: "Chennai",
      results: [
        {
          name: "Chennai",
          country: "India",
          administrative_region: "Tamil Nadu",
          latitude: 13.0827,
          longitude: 80.2707,
        },
      ],
    });
    vi.mocked(weatherApi.getCurrentWeather).mockResolvedValueOnce({
      latitude: 13.0827,
      longitude: 80.2707,
      timezone: "Asia/Kolkata",
      current: {
        time: "2026-12-08T00:00",
        temperature: 25,
        apparent_temperature: 27,
        relative_humidity: 75,
        weather_code: 1,
        weather_description: "Mainly clear",
        precipitation: 0,
        cloud_cover: 20,
        pressure: 1013,
        wind_speed: 12,
        wind_direction: 45,
        uv_index: 0,
      },
    });
    vi.mocked(weatherApi.getWeatherForecast).mockResolvedValueOnce({
      latitude: 13.0827,
      longitude: 80.2707,
      timezone: "Asia/Kolkata",
      daily: [],
    });
    vi.mocked(weatherApi.getAirQuality).mockResolvedValueOnce({
      latitude: 13.0827,
      longitude: 80.2707,
      timezone: "Asia/Kolkata",
      air_quality: {
        time: "2026-12-08T00:00",
        european_aqi: 30,
        us_aqi: 55,
        pm2_5: 15,
        pm10: 25,
        carbon_monoxide: 200,
        nitrogen_dioxide: 12,
        ozone: 40,
        category: "Moderate",
        health_guidance: "Acceptable air quality.",
      },
    });
    vi.mocked(weatherApi.getWeatherIntelligence).mockResolvedValueOnce({
      is_rule_based: true,
      methodology_note: "Rule-based.",
      recommendations: [],
    });
    vi.mocked(weatherApi.getYouTubeRecommendations).mockResolvedValueOnce({
      available: false,
      query: "weather",
      message: "Key not configured",
      videos: [],
    });

    render(<WeatherDashboard />);

    const input = screen.getByLabelText("Search city or location");
    fireEvent.change(input, { target: { value: "Chennai" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByText("25°C")).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "°F" }));
    expect(screen.getByText("77°F")).toBeInTheDocument();
  });

  it("displays an error alert when weather API fails", async () => {
    vi.mocked(weatherApi.searchLocations).mockResolvedValueOnce({
      query: "Chennai",
      results: [
        {
          name: "Chennai",
          country: "India",
          administrative_region: "Tamil Nadu",
          latitude: 13.0827,
          longitude: 80.2707,
        },
      ],
    });
    vi.mocked(weatherApi.getCurrentWeather).mockRejectedValueOnce(
      new weatherApi.WeatherApiError("Upstream weather service timed out.", 504)
    );
    vi.mocked(weatherApi.getWeatherForecast).mockRejectedValueOnce(
      new weatherApi.WeatherApiError("Upstream weather service timed out.", 504)
    );

    render(<WeatherDashboard />);
    const input = screen.getByLabelText("Search city or location");
    fireEvent.change(input, { target: { value: "Chennai" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => {
      expect(screen.getByRole("alert")).toHaveTextContent(
        "Upstream weather service timed out."
      );
    });
  });
});
