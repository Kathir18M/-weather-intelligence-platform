"use client";

import { useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  convertTemp,
  formatTemp,
  getHistoricalWeather,
  WeatherApiError,
} from "@/services/weatherApi";
import type {
  HistoricalWeatherResponse,
  SelectedLocation,
  TemperatureUnit,
} from "@/types/weather";

interface HistoricalPanelProps {
  location: SelectedLocation | null;
  unit: TemperatureUnit;
  historical: HistoricalWeatherResponse | null;
  onHistoricalLoaded: (data: HistoricalWeatherResponse) => void;
}

function defaultPastDates(): { start: string; end: string } {
  const end = new Date();
  end.setDate(end.getDate() - 3);
  const start = new Date(end);
  start.setDate(end.getDate() - 7);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

export function HistoricalPanel({
  location,
  unit,
  historical,
  onHistoricalLoaded,
}: HistoricalPanelProps) {
  const defaults = defaultPastDates();
  const [startDate, setStartDate] = useState(defaults.start);
  const [endDate, setEndDate] = useState(defaults.end);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFetch(e: React.FormEvent) {
    e.preventDefault();
    if (!location) {
      setError("Select a location first to query historical archive weather.");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const data = await getHistoricalWeather(
        location.latitude,
        location.longitude,
        startDate,
        endDate
      );
      onHistoricalLoaded(data);
    } catch (err) {
      if (err instanceof WeatherApiError) {
        setError(err.message);
      } else {
        setError("Failed to fetch historical weather archive.");
      }
    } finally {
      setIsLoading(false);
    }
  }

  const chartData =
    historical?.daily.map((d) => ({
      date: d.date.slice(5),
      max:
        d.temperature_max !== null
          ? Number(convertTemp(d.temperature_max, unit).toFixed(1))
          : null,
      min:
        d.temperature_min !== null
          ? Number(convertTemp(d.temperature_min, unit).toFixed(1))
          : null,
      precip: d.precipitation_sum ?? 0,
    })) ?? [];

  return (
    <section
      aria-label="Historical weather archive"
      className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div>
        <h3 className="text-lg font-semibold text-white">
          Historical Weather Archive
        </h3>
        <p className="text-xs text-slate-400">
          Powered by Open-Meteo Archive API (past dates up to 2 days ago, max 90 days per query).
        </p>
      </div>

      <form
        onSubmit={handleFetch}
        className="flex flex-col gap-3 rounded-xl border border-white/10 bg-slate-900/60 p-4 sm:flex-row sm:items-end"
      >
        <label className="flex flex-1 flex-col gap-1 text-xs text-slate-300">
          Start Date
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            required
            className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100"
          />
        </label>

        <label className="flex flex-1 flex-col gap-1 text-xs text-slate-300">
          End Date
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            required
            className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100"
          />
        </label>

        <button
          type="submit"
          disabled={isLoading || !location}
          className="rounded-lg bg-sky-500/20 px-4 py-2 text-sm font-medium text-sky-200 transition hover:bg-sky-500/30 disabled:opacity-50"
        >
          {isLoading ? "Loading..." : "Load Historical Data"}
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {historical && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-xs text-slate-400">Days</div>
              <div className="mt-1 text-base font-semibold text-white">
                {historical.summary.days_count}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-xs text-slate-400">Avg Temp</div>
              <div className="mt-1 text-base font-semibold text-white">
                {historical.summary.average_temperature !== null
                  ? formatTemp(historical.summary.average_temperature, unit)
                  : "N/A"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-xs text-slate-400">Highest</div>
              <div className="mt-1 text-base font-semibold text-white">
                {historical.summary.max_temperature !== null
                  ? formatTemp(historical.summary.max_temperature, unit)
                  : "N/A"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-xs text-slate-400">Total Precip</div>
              <div className="mt-1 text-base font-semibold text-sky-300">
                {historical.summary.total_precipitation !== null
                  ? `${historical.summary.total_precipitation.toFixed(1)} mm`
                  : "N/A"}
              </div>
            </div>
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-xs text-slate-400">Max Wind</div>
              <div className="mt-1 text-base font-semibold text-white">
                {historical.summary.max_wind_speed !== null
                  ? `${historical.summary.max_wind_speed.toFixed(1)} km/h`
                  : "N/A"}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
              <h4 className="mb-3 text-sm font-medium text-slate-200">
                Historical Max / Min Temperature (°{unit})
              </h4>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "rgba(255,255,255,0.12)",
                        borderRadius: "0.75rem",
                      }}
                    />
                    <Legend />
                    <Line type="monotone" dataKey="max" name={`Max (°${unit})`} stroke="#38bdf8" strokeWidth={2} />
                    <Line type="monotone" dataKey="min" name={`Min (°${unit})`} stroke="#818cf8" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
              <h4 className="mb-3 text-sm font-medium text-slate-200">
                Historical Daily Precipitation (mm)
              </h4>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={12} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "rgba(255,255,255,0.12)",
                        borderRadius: "0.75rem",
                      }}
                    />
                    <Bar dataKey="precip" name="Precipitation (mm)" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
