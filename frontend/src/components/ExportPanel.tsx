"use client";

import { useState } from "react";
import { getExportUrl } from "@/services/weatherApi";

const EXPORT_FORMATS: Array<{
  id: "json" | "csv" | "xml" | "pdf" | "markdown";
  label: string;
  desc: string;
}> = [
  { id: "json", label: "JSON", desc: "Structured machine-readable dataset" },
  { id: "csv", label: "CSV", desc: "Spreadsheet-ready tabular export" },
  { id: "xml", label: "XML", desc: "Standard XML weather report" },
  { id: "pdf", label: "PDF", desc: "Formatted printable ReportLab report" },
  { id: "markdown", label: "Markdown", desc: "Documentation-ready Markdown table" },
];

export function ExportPanel() {
  const [locationFilter, setLocationFilter] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");

  return (
    <section
      aria-label="Export weather reports"
      className="space-y-5 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div>
        <h3 className="text-lg font-semibold text-white">Export Weather Reports</h3>
        <p className="text-xs text-slate-400">
          Download saved PostgreSQL weather records in JSON, CSV, XML, PDF, or Markdown format.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-white/10 bg-slate-900/60 p-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Filter by Location (optional)
          <input
            type="text"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
            placeholder="e.g. Chennai"
            className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          Start Date (optional)
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-slate-300">
          End Date (optional)
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="rounded-lg border border-white/10 bg-slate-950/70 px-3 py-2 text-sm text-slate-100"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {EXPORT_FORMATS.map((fmt) => (
          <a
            key={fmt.id}
            href={getExportUrl(fmt.id, {
              location_name: locationFilter,
              start_date: startDate,
              end_date: endDate,
            })}
            download
            className="flex flex-col justify-between rounded-xl border border-white/10 bg-slate-900/60 p-4 transition hover:border-sky-400/40 hover:bg-slate-900/90"
          >
            <div>
              <div className="text-sm font-semibold text-sky-300">{fmt.label}</div>
              <p className="mt-1 text-xs text-slate-400">{fmt.desc}</p>
            </div>
            <span className="mt-4 text-xs font-medium text-slate-200">
              Download .{fmt.id === "markdown" ? "md" : fmt.id} →
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
