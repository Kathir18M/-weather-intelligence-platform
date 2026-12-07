"use client";

import { useEffect, useId, useRef, useState } from "react";
import { searchLocations, WeatherApiError } from "@/services/weatherApi";
import type { LocationResult } from "@/types/weather";

interface LocationSearchProps {
  onSelectLocation: (location: LocationResult) => void;
  onUseMyLocation: () => void;
  isLocating: boolean;
}

export function LocationSearch({
  onSelectLocation,
  onUseMyLocation,
  isLocating,
}: LocationSearchProps) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<LocationResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsSearching(true);
      setSearchError(null);
      try {
        const data = await searchLocations(trimmed, controller.signal);
        setSuggestions(data.results);
        setIsOpen(true);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") {
          return;
        }
        setSuggestions([]);
        setIsOpen(true);
        if (err instanceof WeatherApiError) {
          setSearchError(err.message);
        } else {
          setSearchError("Unable to search locations right now.");
        }
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) {
      setSearchError("Please enter a city or place name.");
      setSuggestions([]);
      setIsOpen(true);
      return;
    }

    if (suggestions.length > 0) {
      handlePick(suggestions[0]);
      return;
    }

    setIsSearching(true);
    setSearchError(null);
    try {
      const data = await searchLocations(trimmed);
      setSuggestions(data.results);
      if (data.results.length > 0) {
        handlePick(data.results[0]);
      } else {
        setIsOpen(true);
      }
    } catch (err) {
      setSuggestions([]);
      setIsOpen(true);
      if (err instanceof WeatherApiError) {
        setSearchError(err.message);
      } else {
        setSearchError("Unable to search locations right now.");
      }
    } finally {
      setIsSearching(false);
    }
  }

  function handlePick(item: LocationResult) {
    setQuery(
      [item.name, item.administrative_region, item.country]
        .filter(Boolean)
        .join(", ")
    );
    setIsOpen(false);
    setSearchError(null);
    onSelectLocation(item);
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
      <div ref={containerRef} className="relative flex-1">
        <form onSubmit={handleSubmit} className="relative flex items-center">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-slate-400"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
          </svg>
          <input
            type="search"
            role="combobox"
            value={query}
            onChange={(e) => {
              const nextValue = e.target.value;
              setQuery(nextValue);
              if (nextValue.trim().length < 2) {
                setSuggestions([]);
                setSearchError(null);
                setIsSearching(false);
              }
              if (!isOpen) setIsOpen(true);
            }}
            onFocus={() => {
              if (suggestions.length > 0 || searchError) setIsOpen(true);
            }}
            onKeyDown={(e) => {
              if (e.key === "Escape") setIsOpen(false);
            }}
            placeholder="Search city or region (e.g. Chennai, London, Tokyo)..."
            aria-label="Search city or location"
            aria-expanded={isOpen}
            aria-controls={listboxId}
            aria-autocomplete="list"
            className="w-full rounded-xl border border-white/10 bg-slate-900/70 py-3 pl-10 pr-24 text-sm text-slate-100 placeholder:text-slate-400 backdrop-blur-md transition focus:border-sky-400/60 focus:outline-none focus:ring-2 focus:ring-sky-400/20"
          />
          <button
            type="submit"
            disabled={isSearching}
            className="absolute right-1.5 rounded-lg bg-sky-500/20 px-3 py-1.5 text-xs font-medium text-sky-200 transition hover:bg-sky-500/30 disabled:opacity-50"
          >
            {isSearching ? "Searching..." : "Search"}
          </button>
        </form>

        {isOpen && (suggestions.length > 0 || searchError || isSearching) && (
          <div
            id={listboxId}
            role="listbox"
            aria-label="Location suggestions"
            className="absolute z-30 mt-2 w-full overflow-hidden rounded-xl border border-white/10 bg-slate-900/95 shadow-2xl backdrop-blur-xl"
          >
            {isSearching && suggestions.length === 0 && (
              <div className="px-4 py-3 text-sm text-slate-400">
                Searching matching locations...
              </div>
            )}

            {!isSearching && searchError && (
              <div className="px-4 py-3 text-sm text-amber-300">
                {searchError}
              </div>
            )}

            {suggestions.map((item) => {
              const subtitle = [item.administrative_region, item.country]
                .filter(Boolean)
                .join(", ");
              return (
                <button
                  key={`${item.name}-${item.latitude}-${item.longitude}`}
                  type="button"
                  role="option"
                  aria-selected={false}
                  onClick={() => handlePick(item)}
                  className="flex w-full items-center justify-between border-b border-white/5 px-4 py-3 text-left transition last:border-b-0 hover:bg-white/[0.06]"
                >
                  <div>
                    <div className="text-sm font-medium text-slate-100">
                      {item.name}
                    </div>
                    {subtitle && (
                      <div className="text-xs text-slate-400">{subtitle}</div>
                    )}
                  </div>
                  <span className="font-mono text-xs text-slate-500">
                    {item.latitude.toFixed(2)}, {item.longitude.toFixed(2)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onUseMyLocation}
        disabled={isLocating}
        className="inline-flex items-center justify-center gap-2 rounded-xl border border-sky-400/25 bg-sky-500/15 px-4 py-3 text-sm font-medium text-sky-100 backdrop-blur-md transition hover:bg-sky-500/25 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          className="h-4 w-4 text-sky-300"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          <circle cx="12" cy="12" r="7" />
        </svg>
        {isLocating ? "Locating..." : "Use My Location"}
      </button>
    </div>
  );
}
