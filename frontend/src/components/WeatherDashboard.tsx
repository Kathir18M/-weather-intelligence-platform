"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { AboutPanel } from "@/components/AboutPanel";
import { AirQualityPanel } from "@/components/AirQualityPanel";
import { AnalyticsPanel } from "@/components/AnalyticsPanel";
import { CurrentWeatherCard } from "@/components/CurrentWeatherCard";
import { ExportPanel } from "@/components/ExportPanel";
import { ForecastGrid } from "@/components/ForecastGrid";
import { HistoricalPanel } from "@/components/HistoricalPanel";
import { IntelligencePanel } from "@/components/IntelligencePanel";
import { LocationSearch } from "@/components/LocationSearch";
import { SavedRecordsPanel } from "@/components/SavedRecordsPanel";
import { YouTubePanel } from "@/components/YouTubePanel";
import {
  createWeatherRecord,
  getAirQuality,
  getCurrentWeather,
  getWeatherForecast,
  getWeatherIntelligence,
  getYouTubeRecommendations,
  WeatherApiError,
} from "@/services/weatherApi";
import type {
  AirQualityResponse,
  CurrentWeatherResponse,
  HistoricalWeatherResponse,
  LocationResult,
  SelectedLocation,
  TemperatureUnit,
  WeatherForecastResponse,
  WeatherIntelligenceResponse,
  YouTubeRecommendationsResponse,
} from "@/types/weather";

const MapPanel = dynamic(
  () => import("@/components/MapPanel").then((m) => m.MapPanel),
  {
    ssr: false,
    loading: () => (
      <div className="h-96 animate-pulse rounded-2xl border border-white/10 bg-white/[0.03]" />
    ),
  }
);

type DashboardTab =
  | "overview"
  | "forecast"
  | "air-quality"
  | "historical"
  | "analytics"
  | "map"
  | "saved"
  | "exports"
  | "about";

const TABS: Array<{ id: DashboardTab; label: string }> = [
  { id: "overview", label: "Dashboard" },
  { id: "forecast", label: "5-Day Forecast" },
  { id: "air-quality", label: "Air Quality" },
  { id: "historical", label: "Historical" },
  { id: "analytics", label: "Analytics" },
  { id: "map", label: "Interactive Map" },
  { id: "saved", label: "Saved Locations" },
  { id: "exports", label: "Export Reports" },
  { id: "about", label: "About" },
];

export function WeatherDashboard() {
  const [activeTab, setActiveTab] = useState<DashboardTab>("overview");
  const [unit, setUnit] = useState<TemperatureUnit>("C");

  const [selectedLocation, setSelectedLocation] =
    useState<SelectedLocation | null>(null);
  const [gpsCoordinates, setGpsCoordinates] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);

  const [currentWeather, setCurrentWeather] =
    useState<CurrentWeatherResponse | null>(null);
  const [forecast, setForecast] = useState<WeatherForecastResponse | null>(null);
  const [airQuality, setAirQuality] = useState<AirQualityResponse | null>(null);
  const [intelligence, setIntelligence] =
    useState<WeatherIntelligenceResponse | null>(null);
  const [youtube, setYoutube] =
    useState<YouTubeRecommendationsResponse | null>(null);
  const [historical, setHistorical] =
    useState<HistoricalWeatherResponse | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [savedRefreshTrigger, setSavedRefreshTrigger] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const loadWeatherForLocation = useCallback(
    async (location: SelectedLocation) => {
      setSelectedLocation(location);
      setIsLoading(true);
      setErrorMessage(null);
      setSaveStatus(null);
      setHistorical(null);

      try {
        const [currentData, forecastData] = await Promise.all([
          getCurrentWeather(location.latitude, location.longitude),
          getWeatherForecast(location.latitude, location.longitude),
        ]);
        setCurrentWeather(currentData);
        setForecast(forecastData);

        const [aqRes, intelRes, ytRes] = await Promise.allSettled([
          getAirQuality(location.latitude, location.longitude),
          getWeatherIntelligence(location.latitude, location.longitude),
          getYouTubeRecommendations(
            currentData.current.weather_description,
            location.label
          ),
        ]);

        setAirQuality(aqRes.status === "fulfilled" ? aqRes.value : null);
        setIntelligence(intelRes.status === "fulfilled" ? intelRes.value : null);
        setYoutube(ytRes.status === "fulfilled" ? ytRes.value : null);
      } catch (err) {
        setCurrentWeather(null);
        setForecast(null);
        setAirQuality(null);
        setIntelligence(null);
        setYoutube(null);
        if (err instanceof WeatherApiError) {
          setErrorMessage(err.message);
        } else {
          setErrorMessage("Failed to load weather data. Please try again.");
        }
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  function handleSelectLocation(item: LocationResult) {
    const subtitle = [item.administrative_region, item.country]
      .filter(Boolean)
      .join(", ");
    void loadWeatherForLocation({
      label: item.name,
      country: item.country,
      subtitle: subtitle || undefined,
      latitude: item.latitude,
      longitude: item.longitude,
    });
  }

  function handleUseMyLocation() {
    if (typeof window === "undefined" || !("geolocation" in navigator)) {
      setErrorMessage(
        "Geolocation is not supported by your browser. Please search for a city instead."
      );
      return;
    }

    setIsLocating(true);
    setErrorMessage(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const { latitude, longitude } = position.coords;
        setGpsCoordinates({ latitude, longitude });
        void loadWeatherForLocation({
          label: "My Current Location",
          subtitle: "Browser GPS coordinates",
          latitude,
          longitude,
        });
      },
      (geoError) => {
        setIsLocating(false);
        switch (geoError.code) {
          case geoError.PERMISSION_DENIED:
            setErrorMessage(
              "Location permission was denied. Allow location access or search for a city above."
            );
            break;
          case geoError.POSITION_UNAVAILABLE:
            setErrorMessage(
              "Your current position is unavailable. Please try searching for a city."
            );
            break;
          case geoError.TIMEOUT:
            setErrorMessage(
              "Location request timed out. Please try again or search for a city."
            );
            break;
          default:
            setErrorMessage(
              "Unable to determine your location. Please search for a city."
            );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  }

  async function handleSaveSnapshot() {
    if (!selectedLocation || !currentWeather) return;
    setIsSaving(true);
    setSaveStatus(null);
    const today = new Date().toISOString().slice(0, 10);
    const endDate =
      forecast?.daily[forecast.daily.length - 1]?.date ?? today;
    try {
      await createWeatherRecord({
        location_name: selectedLocation.label,
        country: selectedLocation.country ?? null,
        latitude: selectedLocation.latitude,
        longitude: selectedLocation.longitude,
        start_date: today,
        end_date: endDate,
        weather_data: {
          current: currentWeather.current,
          daily: forecast?.daily ?? [],
          air_quality: airQuality?.air_quality ?? null,
        },
      });
      setSaveStatus("Saved to PostgreSQL");
      setSavedRefreshTrigger((n) => n + 1);
    } catch (err) {
      if (err instanceof WeatherApiError) {
        setSaveStatus(err.message);
      } else {
        setSaveStatus("Failed to save snapshot.");
      }
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#060d1f] bg-[radial-gradient(ellipse_at_top,_rgba(14,116,144,0.22),_transparent_55%)] text-slate-100">
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 border-b border-white/10 pb-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sky-400">
              Weather Intelligence Platform
            </p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Live Atmospheric Intelligence
            </h1>
          </div>

          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Temperature unit"
              className="inline-flex rounded-xl border border-white/10 bg-slate-900/70 p-1 text-xs font-medium"
            >
              <button
                type="button"
                onClick={() => setUnit("C")}
                className={`rounded-lg px-3 py-1 transition ${
                  unit === "C"
                    ? "bg-sky-500/25 text-sky-200"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                °C
              </button>
              <button
                type="button"
                onClick={() => setUnit("F")}
                className={`rounded-lg px-3 py-1 transition ${
                  unit === "F"
                    ? "bg-sky-500/25 text-sky-200"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                °F
              </button>
            </div>
          </div>
        </header>

        <LocationSearch
          onSelectLocation={handleSelectLocation}
          onUseMyLocation={handleUseMyLocation}
          isLocating={isLocating}
        />

        <nav
          aria-label="Dashboard sections"
          className="flex flex-wrap gap-2 border-b border-white/10 pb-3"
        >
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-medium transition ${
                activeTab === tab.id
                  ? "bg-sky-500/25 text-sky-100 ring-1 ring-sky-400/40"
                  : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
          >
            {errorMessage}
          </div>
        )}

        {isLoading && (
          <div
            aria-live="polite"
            className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-8 backdrop-blur-md"
          >
            <div className="flex items-center gap-3 text-sm text-sky-200">
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-sky-300 border-t-transparent" />
              Fetching live weather data for {selectedLocation?.label}...
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="h-24 animate-pulse rounded-xl bg-white/[0.05]"
                />
              ))}
            </div>
          </div>
        )}

        {!isLoading &&
          !currentWeather &&
          !errorMessage &&
          ["overview", "forecast", "air-quality", "analytics"].includes(activeTab) && (
            <section className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] p-10 text-center">
              <h2 className="text-lg font-medium text-slate-100">
                Search a city or use your current location
              </h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
                Enter any city, town, or landmark in the search bar above, or click{" "}
                <span className="font-medium text-sky-300">Use My Location</span> to
                load live conditions, air quality, and a 5-day forecast.
              </p>
            </section>
          )}

        {!isLoading && activeTab === "overview" && currentWeather && selectedLocation && (
          <div className="space-y-6">
            <CurrentWeatherCard
              location={selectedLocation}
              data={currentWeather}
              unit={unit}
              onSaveRecord={() => void handleSaveSnapshot()}
              isSaving={isSaving}
              saveStatus={saveStatus}
            />
            <IntelligencePanel intelligence={intelligence} />
            {forecast && forecast.daily.length > 0 && (
              <ForecastGrid daily={forecast.daily} unit={unit} />
            )}
            <YouTubePanel data={youtube} />
          </div>
        )}

        {!isLoading && activeTab === "forecast" && forecast && forecast.daily.length > 0 && (
          <ForecastGrid daily={forecast.daily} unit={unit} />
        )}

        {!isLoading && activeTab === "air-quality" && (
          <AirQualityPanel data={airQuality} />
        )}

        {activeTab === "historical" && (
          <HistoricalPanel
            location={selectedLocation}
            unit={unit}
            historical={historical}
            onHistoricalLoaded={setHistorical}
          />
        )}

        {!isLoading && activeTab === "analytics" && (
          <AnalyticsPanel
            current={currentWeather}
            daily={forecast?.daily ?? []}
            historical={historical}
            unit={unit}
          />
        )}

        {activeTab === "map" && (
          <MapPanel
            selectedLocation={selectedLocation}
            gpsCoordinates={gpsCoordinates}
            onSelectCoordinates={(lat, lng) => {
              setActiveTab("overview");
              void loadWeatherForLocation({
                label: `Map Point (${lat.toFixed(2)}°, ${lng.toFixed(2)}°)`,
                subtitle: "Selected on OpenStreetMap",
                latitude: lat,
                longitude: lng,
              });
            }}
          />
        )}

        {activeTab === "saved" && (
          <SavedRecordsPanel
            refreshTrigger={savedRefreshTrigger}
            onOpenRecord={(loc) => {
              setActiveTab("overview");
              void loadWeatherForLocation(loc);
            }}
          />
        )}

        {activeTab === "exports" && <ExportPanel />}

        {activeTab === "about" && <AboutPanel />}
      </main>
    </div>
  );
}
