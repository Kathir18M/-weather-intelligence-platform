"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { SelectedLocation } from "@/types/weather";

interface MapPanelProps {
  selectedLocation: SelectedLocation | null;
  gpsCoordinates: { latitude: number; longitude: number } | null;
  onSelectCoordinates?: (latitude: number, longitude: number) => void;
}

export function MapPanel({
  selectedLocation,
  gpsCoordinates,
  onSelectCoordinates,
}: MapPanelProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.LayerGroup | null>(null);

  const centerLat = selectedLocation?.latitude ?? gpsCoordinates?.latitude ?? 13.0827;
  const centerLng = selectedLocation?.longitude ?? gpsCoordinates?.longitude ?? 80.2707;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) {
      return;
    }

    const map = L.map(containerRef.current).setView([centerLat, centerLng], 10);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    map.on("click", (event: L.LeafletMouseEvent) => {
      if (onSelectCoordinates) {
        onSelectCoordinates(
          Number(event.latlng.lat.toFixed(4)),
          Number(event.latlng.lng.toFixed(4))
        );
      }
    });

    mapRef.current = map;
    markersRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const group = markersRef.current;
    if (!map || !group) return;

    group.clearLayers();
    map.setView([centerLat, centerLng], selectedLocation ? 10 : 5);

    if (selectedLocation) {
      L.circleMarker([selectedLocation.latitude, selectedLocation.longitude], {
        radius: 9,
        color: "#38bdf8",
        fillColor: "#0284c7",
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindPopup(
          `<strong>${selectedLocation.label}</strong><br/>${selectedLocation.latitude.toFixed(
            4
          )}, ${selectedLocation.longitude.toFixed(4)}`
        )
        .addTo(group);
    }

    if (gpsCoordinates) {
      L.circleMarker([gpsCoordinates.latitude, gpsCoordinates.longitude], {
        radius: 8,
        color: "#34d399",
        fillColor: "#10b981",
        fillOpacity: 0.9,
        weight: 2,
      })
        .bindPopup(
          `<strong>My GPS Location</strong><br/>${gpsCoordinates.latitude.toFixed(
            4
          )}, ${gpsCoordinates.longitude.toFixed(4)}`
        )
        .addTo(group);
    }
  }, [centerLat, centerLng, selectedLocation, gpsCoordinates]);

  return (
    <section
      aria-label="Interactive weather map"
      className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.03] p-6 backdrop-blur-md"
    >
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Interactive Location Map
          </h3>
          <p className="text-xs text-slate-400">
            Click anywhere on the map to fetch weather for those coordinates.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 font-mono text-xs text-slate-300">
          <span className="rounded-lg border border-sky-400/30 bg-sky-500/10 px-3 py-1">
            Selected: {centerLat.toFixed(4)}°, {centerLng.toFixed(4)}°
          </span>
          {gpsCoordinates && (
            <span className="rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1">
              GPS: {gpsCoordinates.latitude.toFixed(4)}°,{" "}
              {gpsCoordinates.longitude.toFixed(4)}°
            </span>
          )}
        </div>
      </div>

      <div
        ref={containerRef}
        className="h-96 w-full overflow-hidden rounded-xl border border-white/10"
      />
    </section>
  );
}
