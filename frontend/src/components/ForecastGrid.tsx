import { WeatherIcon } from "@/components/WeatherIcon";
import { formatTemp } from "@/services/weatherApi";
import type { DailyForecastItem, TemperatureUnit } from "@/types/weather";

interface ForecastGridProps {
  daily: DailyForecastItem[];
  unit: TemperatureUnit;
}

function formatDayLabel(dateStr: string, index: number): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (index === 0) return "Today";
  return date.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
}

function formatShortDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

function formatTime(isoDateTime: string): string {
  const parts = isoDateTime.split("T");
  return parts[1] ? parts[1].slice(0, 5) : isoDateTime;
}

export function ForecastGrid({ daily, unit }: ForecastGridProps) {
  return (
    <section aria-label="5-day weather forecast" className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold tracking-tight text-slate-100">
          5-Day Forecast
        </h3>
        <span className="text-xs text-slate-400">
          Daily outlook &amp; solar window
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {daily.map((day, idx) => (
          <article
            key={day.date}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-md transition hover:border-sky-400/30 hover:bg-white/[0.06]"
          >
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-white">
                    {formatDayLabel(day.date, idx)}
                  </div>
                  <div className="text-xs text-slate-400">
                    {formatShortDate(day.date)}
                  </div>
                </div>
                <WeatherIcon code={day.weather_code} className="h-9 w-9" />
              </div>

              <p className="mt-3 text-xs font-medium text-sky-200/90">
                {day.weather_description}
              </p>
            </div>

            <div className="mt-4 space-y-2.5 border-t border-white/10 pt-3">
              <div className="flex items-baseline justify-between">
                <span className="text-xs text-slate-400">High / Low</span>
                <span className="font-mono text-sm font-semibold text-white">
                  {formatTemp(day.temperature_max, unit)}{" "}
                  <span className="font-normal text-slate-400">
                    / {formatTemp(day.temperature_min, unit)}
                  </span>
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Precip. Prob.</span>
                <span className="font-medium text-sky-300">
                  {day.precipitation_probability_max !== null
                    ? `${Math.round(day.precipitation_probability_max)}%`
                    : "N/A"}
                </span>
              </div>

              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-400">Max UV</span>
                <span className="font-medium text-slate-200">
                  {day.uv_index_max !== null ? day.uv_index_max.toFixed(1) : "N/A"}
                </span>
              </div>

              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Sunrise {formatTime(day.sunrise)}</span>
                <span>Sunset {formatTime(day.sunset)}</span>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
