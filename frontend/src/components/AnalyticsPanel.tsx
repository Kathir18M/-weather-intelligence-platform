"use client";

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
import { convertTemp } from "@/services/weatherApi";
import type {
  CurrentWeatherResponse,
  DailyForecastItem,
  HistoricalWeatherResponse,
  TemperatureUnit,
} from "@/types/weather";

interface AnalyticsPanelProps {
  current: CurrentWeatherResponse | null;
  daily: DailyForecastItem[];
  historical: HistoricalWeatherResponse | null;
  unit: TemperatureUnit;
}

export function AnalyticsPanel({
  current,
  daily,
  historical,
  unit,
}: AnalyticsPanelProps) {
  if (!daily.length) {
    return (
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-slate-400">
        Select a location to view interactive temperature, precipitation, and weather analytics.
      </section>
    );
  }

  const forecastChartData = daily.map((d) => ({
    date: d.date.slice(5),
    maxTemp: Number(convertTemp(d.temperature_max, unit).toFixed(1)),
    minTemp: Number(convertTemp(d.temperature_min, unit).toFixed(1)),
    precipProb: d.precipitation_probability_max ?? 0,
    uvMax: d.uv_index_max ?? 0,
  }));

  const avgMax = (
    forecastChartData.reduce((acc, d) => acc + d.maxTemp, 0) /
    forecastChartData.length
  ).toFixed(1);
  const avgMin = (
    forecastChartData.reduce((acc, d) => acc + d.minTemp, 0) /
    forecastChartData.length
  ).toFixed(1);
  const peakPrecip = Math.max(...forecastChartData.map((d) => d.precipProb));

  const historicalChartData =
    historical?.daily.map((d) => ({
      date: d.date.slice(5),
      meanTemp:
        d.temperature_mean !== null
          ? Number(convertTemp(d.temperature_mean, unit).toFixed(1))
          : null,
      precip: d.precipitation_sum ?? 0,
      wind: d.wind_speed_max ?? 0,
    })) ?? [];

  return (
    <section
      aria-label="Weather analytics and charts"
      className="space-y-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Weather Analytics &amp; Trends
          </h3>
          <p className="text-xs text-slate-400">
            Interactive charts generated from live Open-Meteo data
          </p>
        </div>
        <div className="flex flex-wrap gap-3 text-xs">
          <span className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-1.5 text-slate-200">
            5-Day Avg High: <strong>{avgMax}°{unit}</strong>
          </span>
          <span className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-1.5 text-slate-200">
            5-Day Avg Low: <strong>{avgMin}°{unit}</strong>
          </span>
          <span className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-1.5 text-slate-200">
            Peak Rain Prob: <strong>{peakPrecip}%</strong>
          </span>
          {current && (
            <span className="rounded-lg border border-white/10 bg-slate-900/60 px-3 py-1.5 text-slate-200">
              Current Wind: <strong>{current.current.wind_speed.toFixed(1)} km/h</strong>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
          <h4 className="mb-3 text-sm font-medium text-slate-200">
            5-Day Temperature Range (°{unit})
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecastChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "0.75rem",
                    color: "#f1f5f9",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="maxTemp"
                  name={`Max Temp (°${unit})`}
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                <Line
                  type="monotone"
                  dataKey="minTemp"
                  name={`Min Temp (°${unit})`}
                  stroke="#818cf8"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
          <h4 className="mb-3 text-sm font-medium text-slate-200">
            5-Day Precipitation Probability (%) &amp; Max UV
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={forecastChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "0.75rem",
                    color: "#f1f5f9",
                  }}
                />
                <Legend />
                <Bar
                  dataKey="precipProb"
                  name="Precip. Prob (%)"
                  fill="#0ea5e9"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="uvMax"
                  name="Max UV Index"
                  fill="#f59e0b"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {historicalChartData.length > 0 && (
        <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
          <h4 className="mb-3 text-sm font-medium text-slate-200">
            Historical Temperature &amp; Wind Trend ({historical?.start_date} to{" "}
            {historical?.end_date})
          </h4>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={historicalChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "rgba(255,255,255,0.12)",
                    borderRadius: "0.75rem",
                    color: "#f1f5f9",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="meanTemp"
                  name={`Mean Temp (°${unit})`}
                  stroke="#34d399"
                  strokeWidth={2}
                />
                <Line
                  type="monotone"
                  dataKey="wind"
                  name="Max Wind (km/h)"
                  stroke="#f472b6"
                  strokeWidth={2}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </section>
  );
}
