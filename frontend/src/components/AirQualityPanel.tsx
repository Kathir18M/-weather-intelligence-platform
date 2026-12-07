import type { AirQualityResponse } from "@/types/weather";

interface AirQualityPanelProps {
  data: AirQualityResponse | null;
}

function fmt(value: number | null, unit: string): string {
  if (value === null || value === undefined) return "Unavailable";
  return `${value.toFixed(1)} ${unit}`;
}

export function AirQualityPanel({ data }: AirQualityPanelProps) {
  if (!data) {
    return (
      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-slate-400">
        Air quality data is not loaded yet. Select a location to inspect live AQI and pollutants.
      </section>
    );
  }

  const aq = data.air_quality;
  const pollutants = [
    { label: "US AQI", value: aq.us_aqi !== null ? Math.round(aq.us_aqi).toString() : "Unavailable" },
    { label: "European AQI", value: aq.european_aqi !== null ? Math.round(aq.european_aqi).toString() : "Unavailable" },
    { label: "PM2.5", value: fmt(aq.pm2_5, "µg/m³") },
    { label: "PM10", value: fmt(aq.pm10, "µg/m³") },
    { label: "Carbon Monoxide (CO)", value: fmt(aq.carbon_monoxide, "µg/m³") },
    { label: "Nitrogen Dioxide (NO₂)", value: fmt(aq.nitrogen_dioxide, "µg/m³") },
    { label: "Ozone (O₃)", value: fmt(aq.ozone, "µg/m³") },
  ];

  return (
    <section
      aria-label="Air quality metrics"
      className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Air Quality Intelligence
          </h3>
          <p className="text-xs text-slate-400">
            Observed at {aq.time ? aq.time.replace("T", " ") : "latest reading"} ({data.timezone})
          </p>
        </div>
        <span className="self-start rounded-full border border-sky-400/30 bg-sky-500/15 px-3.5 py-1 text-xs font-semibold text-sky-200">
          {aq.category}
        </span>
      </div>

      <p className="rounded-xl border border-white/10 bg-slate-900/50 px-4 py-3 text-sm text-slate-200">
        {aq.health_guidance}
      </p>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {pollutants.map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-white/10 bg-white/[0.03] p-4"
          >
            <div className="text-xs font-medium text-slate-400">{item.label}</div>
            <div className="mt-1.5 text-lg font-semibold text-slate-100">
              {item.value}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
