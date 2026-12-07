import type {
  SeverityLevel,
  WeatherIntelligenceResponse,
} from "@/types/weather";

interface IntelligencePanelProps {
  intelligence: WeatherIntelligenceResponse | null;
}

const SEVERITY_STYLES: Record<SeverityLevel, string> = {
  low: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
  moderate: "border-amber-400/30 bg-amber-500/10 text-amber-200",
  high: "border-orange-400/35 bg-orange-500/15 text-orange-200",
  critical: "border-rose-500/40 bg-rose-500/15 text-rose-200",
};

export function IntelligencePanel({ intelligence }: IntelligencePanelProps) {
  if (!intelligence) {
    return null;
  }

  return (
    <section
      aria-label="Weather intelligence recommendations"
      className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-slate-100">
            Weather Intelligence Advisories
          </h3>
          <p className="text-xs text-slate-400">{intelligence.methodology_note}</p>
        </div>
        <span className="self-start rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-[11px] font-medium text-sky-200">
          Rule-Based Engine
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {intelligence.recommendations.map((rec) => (
          <article
            key={rec.id}
            className="flex flex-col justify-between rounded-xl border border-white/10 bg-slate-900/60 p-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  {rec.category}
                </span>
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase ${SEVERITY_STYLES[rec.severity]}`}
                >
                  {rec.severity}
                </span>
              </div>
              <h4 className="mt-2 text-sm font-semibold text-white">
                {rec.title}
              </h4>
              <p className="mt-1 text-xs leading-relaxed text-slate-300">
                {rec.recommendation}
              </p>
            </div>
            <p className="mt-3 border-t border-white/5 pt-2 font-mono text-[11px] text-slate-400">
              Trigger: {rec.trigger_measurement}
            </p>
          </article>
        ))}
      </div>
    </section>
  );
}
