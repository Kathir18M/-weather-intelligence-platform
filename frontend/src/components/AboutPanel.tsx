export function AboutPanel() {
  return (
    <section
      aria-label="About Weather Intelligence Platform"
      className="space-y-6 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div className="border-b border-white/10 pb-4">
        <p className="text-xs font-semibold uppercase tracking-widest text-sky-400">
          Technical Assessment Submission
        </p>
        <h3 className="mt-1 text-xl font-semibold text-white">
          Weather Intelligence Platform
        </h3>
        <p className="mt-1 text-sm text-slate-300">
          Built by <strong className="text-white">Kathiravan Dhivaghar</strong> for the
          PM Accelerator Full Stack AI Engineer Intern technical assessment.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
          <h4 className="text-sm font-semibold text-white">
            Purpose &amp; Capabilities
          </h4>
          <p className="mt-2 text-xs leading-relaxed text-slate-300">
            Provides real-time atmospheric conditions, 5-day forecasts, historical
            weather archive analysis, air quality monitoring, transparent rule-based
            advisories, interactive OpenStreetMap visualization, PostgreSQL
            record persistence, and multi-format report exports (JSON, CSV, XML,
            PDF, Markdown).
          </p>
        </div>

        <div className="rounded-xl border border-white/10 bg-slate-900/60 p-4">
          <h4 className="text-sm font-semibold text-white">
            Technology Stack &amp; Architecture
          </h4>
          <ul className="mt-2 space-y-1 text-xs text-slate-300">
            <li>• Frontend: Next.js App Router, TypeScript, Tailwind CSS, Recharts, Leaflet</li>
            <li>• Backend: Python 3.11+, FastAPI, SQLAlchemy 2.x, Pydantic, HTTPX</li>
            <li>• Database: PostgreSQL 16 (Docker Compose) + Alembic migrations</li>
            <li>• APIs: Open-Meteo (Forecast, Geocoding, Archive, Air Quality), OpenStreetMap, YouTube Data API v3</li>
          </ul>
        </div>
      </div>

      <div className="rounded-xl border border-sky-400/20 bg-sky-500/5 p-4">
        <h4 className="text-sm font-semibold text-sky-200">
          About PM Accelerator
        </h4>
        <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
          Product Manager Accelerator (pmaccelerator.io), founded by Dr. Nancy Li, is
          a career coaching and training organization focused on helping
          professionals build skills and advance into Product Management and AI
          Product Management roles through programs such as PMA Pro and the AI PM
          Bootcamp.
        </p>
      </div>
    </section>
  );
}
