"use client";

import { useCallback, useEffect, useState } from "react";
import {
  deleteWeatherRecord,
  listWeatherRecords,
  updateWeatherRecord,
  WeatherApiError,
} from "@/services/weatherApi";
import type { SelectedLocation, WeatherRecord } from "@/types/weather";

interface SavedRecordsPanelProps {
  refreshTrigger: number;
  onOpenRecord: (location: SelectedLocation) => void;
}

export function SavedRecordsPanel({
  refreshTrigger,
  onOpenRecord,
}: SavedRecordsPanelProps) {
  const [records, setRecords] = useState<WeatherRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [sortBy, setSortBy] = useState("created_at");
  const [sortOrder, setSortOrder] = useState("desc");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editName, setEditName] = useState("");
  const [editStart, setEditStart] = useState("");
  const [editEnd, setEditEnd] = useState("");

  const fetchRecords = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await listWeatherRecords({
        page,
        page_size: 6,
        sort_by: sortBy,
        sort_order: sortOrder,
      });
      setRecords(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch (err) {
      if (err instanceof WeatherApiError) {
        setError(err.message);
      } else {
        setError("Unable to load saved weather records.");
      }
    } finally {
      setIsLoading(false);
    }
  }, [page, sortBy, sortOrder]);

  useEffect(() => {
    let active = true;
    const run = async () => {
      try {
        const res = await listWeatherRecords({
          page,
          page_size: 6,
          sort_by: sortBy,
          sort_order: sortOrder,
        });
        if (!active) return;
        setRecords(res.items);
        setTotalPages(res.total_pages);
        setTotal(res.total);
        setError(null);
      } catch (err) {
        if (!active) return;
        if (err instanceof WeatherApiError) {
          setError(err.message);
        } else {
          setError("Unable to load saved weather records.");
        }
      } finally {
        if (active) setIsLoading(false);
      }
    };
    void run();
    return () => {
      active = false;
    };
  }, [page, sortBy, sortOrder, refreshTrigger]);

  function startEdit(record: WeatherRecord) {
    setEditingId(record.id);
    setEditName(record.location_name);
    setEditStart(record.start_date);
    setEditEnd(record.end_date);
  }

  async function handleSaveEdit(id: number) {
    setError(null);
    try {
      await updateWeatherRecord(id, {
        location_name: editName,
        start_date: editStart,
        end_date: editEnd,
      });
      setEditingId(null);
      await fetchRecords();
    } catch (err) {
      if (err instanceof WeatherApiError) {
        setError(err.message);
      } else {
        setError("Failed to update record.");
      }
    }
  }

  async function handleDelete(id: number) {
    setError(null);
    try {
      await deleteWeatherRecord(id);
      await fetchRecords();
    } catch (err) {
      if (err instanceof WeatherApiError) {
        setError(err.message);
      } else {
        setError("Failed to delete record.");
      }
    }
  }

  return (
    <section
      aria-label="Saved weather locations and history"
      className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Saved Locations &amp; Search History
          </h3>
          <p className="text-xs text-slate-400">
            Persisted in PostgreSQL ({total} total record{total === 1 ? "" : "s"})
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            aria-label="Sort field"
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-slate-200"
          >
            <option value="created_at">Created Date</option>
            <option value="location_name">Location Name</option>
            <option value="start_date">Start Date</option>
          </select>
          <select
            aria-label="Sort order"
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-white/10 bg-slate-900 px-2.5 py-1.5 text-slate-200"
          >
            <option value="desc">Descending</option>
            <option value="asc">Ascending</option>
          </select>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200"
        >
          {error}
        </div>
      )}

      {isLoading ? (
        <div className="py-6 text-sm text-slate-400">Loading saved records...</div>
      ) : records.length === 0 ? (
        <div className="rounded-xl border border-dashed border-white/15 p-6 text-center text-sm text-slate-400">
          No saved weather records yet. Search for a city and click{" "}
          <strong className="text-emerald-300">Save Weather Snapshot</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {records.map((rec) => (
            <article
              key={rec.id}
              className="rounded-xl border border-white/10 bg-slate-900/60 p-4"
            >
              {editingId === rec.id ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    aria-label="Edit location name"
                    className="w-full rounded-lg border border-white/10 bg-slate-950 px-3 py-1.5 text-sm text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="date"
                      value={editStart}
                      onChange={(e) => setEditStart(e.target.value)}
                      aria-label="Edit start date"
                      className="rounded-lg border border-white/10 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                    <input
                      type="date"
                      value={editEnd}
                      onChange={(e) => setEditEnd(e.target.value)}
                      aria-label="Edit end date"
                      className="rounded-lg border border-white/10 bg-slate-950 px-2.5 py-1.5 text-xs text-white"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveEdit(rec.id)}
                      className="rounded-lg bg-sky-500/20 px-3 py-1 text-xs font-medium text-sky-200"
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="rounded-lg border border-white/10 px-3 py-1 text-xs text-slate-300"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-sm font-semibold text-white">
                          {rec.location_name}
                        </h4>
                        <p className="text-xs text-slate-400">
                          {rec.country || "Coordinates"} · {rec.latitude.toFixed(2)}°,{" "}
                          {rec.longitude.toFixed(2)}°
                        </p>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
                        #{rec.id}
                      </span>
                    </div>
                    <p className="mt-2 font-mono text-xs text-slate-300">
                      {rec.start_date} → {rec.end_date}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2 border-t border-white/5 pt-3">
                    <button
                      type="button"
                      onClick={() =>
                        onOpenRecord({
                          label: rec.location_name,
                          country: rec.country,
                          subtitle: rec.country ?? undefined,
                          latitude: rec.latitude,
                          longitude: rec.longitude,
                        })
                      }
                      className="rounded-lg bg-sky-500/20 px-3 py-1 text-xs font-medium text-sky-200 hover:bg-sky-500/30"
                    >
                      Open
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(rec)}
                      className="rounded-lg border border-white/10 px-3 py-1 text-xs text-slate-200 hover:bg-white/[0.05]"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(rec.id)}
                      className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1 text-xs text-rose-200 hover:bg-rose-500/20"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-white/10 pt-3 text-xs text-slate-400">
          <span>
            Page {page} of {totalPages}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-white/10 px-3 py-1 text-slate-200 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-white/10 px-3 py-1 text-slate-200 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
