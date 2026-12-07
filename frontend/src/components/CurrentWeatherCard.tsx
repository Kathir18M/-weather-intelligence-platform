import { WeatherIcon } from "@/components/WeatherIcon";
import { formatTemp } from "@/services/weatherApi";
import type {
  CurrentWeatherResponse,
  SelectedLocation,
  TemperatureUnit,
} from "@/types/weather";

interface CurrentWeatherCardProps {
  location: SelectedLocation;
  data: CurrentWeatherResponse;
  unit: TemperatureUnit;
  onSaveRecord?: () => void;
  isSaving?: boolean;
  saveStatus?: string | null;
}

function formatWindDirection(degrees: number): string {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  const index = Math.round((degrees % 360) / 45) % 8;
  return `${dirs[index]} (${Math.round(degrees)}°)`;
}

function formatUvLabel(uv: number | null): string {
  if (uv === null) return "N/A";
  if (uv < 3) return `${uv.toFixed(1)} · Low`;
  if (uv < 6) return `${uv.toFixed(1)} · Moderate`;
  if (uv < 8) return `${uv.toFixed(1)} · High`;
  if (uv < 11) return `${uv.toFixed(1)} · Very High`;
  return `${uv.toFixed(1)} · Extreme`;
}

export function CurrentWeatherCard({
  location,
  data,
  unit,
  onSaveRecord,
  isSaving = false,
  saveStatus = null,
}: CurrentWeatherCardProps) {
  const { current } = data;

  const metrics = [
    {
      label: "Humidity",
      value: `${Math.round(current.relative_humidity)}%`,
      sub: "Relative humidity",
    },
    {
      label: "Wind",
      value: `${current.wind_speed.toFixed(1)} km/h`,
      sub: formatWindDirection(current.wind_direction),
    },
    {
      label: "Pressure",
      value: `${Math.round(current.pressure)} hPa`,
      sub: "Mean sea level",
    },
    {
      label: "UV Index",
      value: current.uv_index !== null ? current.uv_index.toFixed(1) : "N/A",
      sub: formatUvLabel(current.uv_index),
    },
    {
      label: "Cloud Cover",
      value: `${Math.round(current.cloud_cover)}%`,
      sub: "Total sky cover",
    },
    {
      label: "Precipitation",
      value: `${current.precipitation.toFixed(1)} mm`,
      sub: "Current rainfall",
    },
  ];

  return (
    <section
      aria-label="Current weather conditions"
      className="rounded-2xl border border-white/10 bg-gradient-to-br from-slate-900/80 via-slate-900/60 to-sky-950/50 p-6 shadow-xl backdrop-blur-md sm:p-8"
    >
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-wider text-sky-300/90">
            <span>Current Conditions</span>
            <span className="text-slate-500">•</span>
            <span className="font-mono text-slate-400">{data.timezone}</span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            {location.label}
          </h2>
          {location.subtitle && (
            <p className="text-sm text-slate-400">{location.subtitle}</p>
          )}
          <p className="font-mono text-xs text-slate-500">
            {data.latitude.toFixed(4)}°, {data.longitude.toFixed(4)}° · Updated{" "}
            {current.time.replace("T", " ")}
          </p>

          {onSaveRecord && (
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={onSaveRecord}
                disabled={isSaving}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-3.5 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25 disabled:opacity-50"
              >
                {isSaving ? "Saving..." : "Save Weather Snapshot"}
              </button>
              {saveStatus && (
                <span className="text-xs text-emerald-300">{saveStatus}</span>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-5 rounded-2xl border border-white/10 bg-white/[0.03] px-6 py-4">
          <WeatherIcon
            code={current.weather_code}
            className="h-14 w-14 shrink-0"
          />
          <div>
            <div className="text-4xl font-semibold tracking-tight text-white sm:text-5xl">
              {formatTemp(current.temperature, unit)}
            </div>
            <div className="mt-1 text-sm font-medium text-sky-200">
              {current.weather_description}
            </div>
            <div className="text-xs text-slate-400">
              Feels like {formatTemp(current.apparent_temperature, unit)}
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
          >
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
              {metric.label}
            </div>
            <div className="mt-1.5 text-lg font-semibold text-slate-100">
              {metric.value}
            </div>
            <div className="mt-0.5 text-xs text-slate-400">{metric.sub}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
