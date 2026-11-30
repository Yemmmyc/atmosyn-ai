"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import type { CityMapState } from "@/components/LeafletMapCanvas";
import { AirQualityResponse, AqiBand, LocationOption } from "@/types/dashboard";

const LeafletMapCanvas = dynamic(
  () => import("@/components/LeafletMapCanvas"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[460px] lg:h-[580px] rounded-2xl border border-theme-border bg-[#120F22] flex items-center justify-center text-sm text-theme-muted">
        Initializing ATMOSYN Global Intelligence Map...
      </div>
    ),
  }
);

export interface GlobalIntelligenceWorkspaceProps {
  selectedLocation: LocationOption;
  cities: CityMapState[];
  onSelectLocation: (locationId: string) => void;
  onRefreshAllCities: () => void;
  isRefreshingAll: boolean;
  isDemoMode: boolean;
  liveAirQuality: AirQualityResponse | null;
  viewMode: "loading" | "live-model" | "stale-cached" | "unavailable" | "demo-fallback";
  onLaunchMission: (objective?: string) => void;
  onNavigateWorkspace: (workspaceId: string) => void;
}

function getAqiPillClass(band: AqiBand | null): string {
  switch (band) {
    case "Good":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-400/40";
    case "Moderate":
      return "bg-[#FFB547]/15 text-[#FFB547] border-[#FFB547]/45";
    case "Unhealthy for Sensitive Groups":
      return "bg-orange-500/15 text-orange-300 border-orange-400/45";
    case "Unhealthy":
      return "bg-rose-500/15 text-rose-300 border-rose-400/45";
    case "Very Unhealthy":
    case "Hazardous":
      return "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-400/45";
    default:
      return "bg-theme-secondary text-theme-muted border-theme-border";
  }
}

export default function GlobalIntelligenceWorkspace({
  selectedLocation,
  cities,
  onSelectLocation,
  onRefreshAllCities,
  isRefreshingAll,
  isDemoMode,
  liveAirQuality,
  viewMode,
  onLaunchMission,
  onNavigateWorkspace,
}: GlobalIntelligenceWorkspaceProps) {
  const isLiveOrCached = viewMode === "live-model" || viewMode === "stale-cached";
  const usAqi =
    isLiveOrCached && liveAirQuality?.aqi.status === "available"
      ? liveAirQuality.aqi.value
      : null;
  const aqiBand =
    isLiveOrCached && liveAirQuality?.aqi.status === "available"
      ? liveAirQuality.aqi.band
      : null;

  const availableCitiesCount = useMemo(
    () =>
      cities.filter(
        (c) =>
          (c.status === "live-model" || c.status === "stale-cached") &&
          c.data?.aqi.value !== null
      ).length,
    [cities]
  );

  const quickMissions = [
    `Investigate environmental conditions and 7-day baseline shifts in ${selectedLocation.city}`,
    `Identify optimal outdoor activity windows and peak risk hours in ${selectedLocation.city}`,
    "Compare live and 7-day historical environmental conditions across Lagos, Abuja, Nairobi, and Accra",
  ];

  return (
    <section
      id="workspace-global"
      aria-labelledby="heading-global-intelligence"
      className="space-y-6"
    >
      {/* Geospatial Command Header Strip */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#8057E8]/15 border border-[#8057E8]/45 px-3 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#B7A3F5]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#35D9F2]" aria-hidden="true" />
              Global Intelligence Observatory
            </span>
            <span className="rounded-full bg-theme-card border border-theme-border px-3 py-1 text-[11px] font-mono text-theme-muted">
              {isDemoMode
                ? "Demo Mode Active • Live Calls Paused"
                : `${availableCitiesCount}/4 African Capitals Live`}
            </span>
          </div>
          <h1
            id="heading-global-intelligence"
            className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F3F1FA]"
          >
            {selectedLocation.display_name} Environmental Intelligence
          </h1>
          <p className="text-sm text-theme-muted max-w-2xl">
            Map-led atmospheric observatory powered by Open-Meteo Copernicus CAMS Global (~45 km grid) and ATMOSYN&apos;s autonomous 6-step Hybrid AI agent.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onLaunchMission()}
            className="rounded-xl bg-[#6D42D8] hover:bg-[#7D52E6] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F3F1FA] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9F2]"
          >
            Open AI Mission Control →
          </button>
          <button
            type="button"
            onClick={onRefreshAllCities}
            disabled={isRefreshingAll || isDemoMode}
            className="rounded-xl bg-theme-card border border-theme-border hover:border-[#35D9F2]/60 px-3.5 py-2.5 text-xs sm:text-sm font-medium text-theme-text disabled:opacity-50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9F2]"
          >
            {isRefreshingAll ? "Syncing Grid..." : "Refresh 4-City Grid"}
          </button>
        </div>
      </div>

      {/* Map-Led Asymmetric Split Layout (8 cols Geospatial Canvas + 4 cols Contextual Intelligence Rail) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Primary Interactive Geospatial Map */}
        <div className="xl:col-span-8 rounded-2xl atmosyn-surface border border-theme-border overflow-hidden flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-3.5 border-b border-theme-border/80 bg-[#1B1633]/80">
            <div className="flex items-center gap-2.5 text-xs">
              <span className="font-mono font-bold uppercase tracking-wider text-[#35D9F2]">
                Spatial Grid View
              </span>
              <span className="text-theme-muted">•</span>
              <span className="text-theme-muted font-mono">
                {selectedLocation.latitude.toFixed(4)}°, {selectedLocation.longitude.toFixed(4)}° ({selectedLocation.timezone})
              </span>
            </div>
            <div className="flex items-center gap-2 text-[11px] font-mono text-[#B7A3F5]">
              <span>Click any city marker to focus observatory</span>
            </div>
          </div>

          <div className="relative flex-1 min-h-[420px] sm:min-h-[500px] lg:min-h-[560px]">
            <div className="w-full h-[420px] sm:h-[500px] lg:h-[560px] [&>div]:!h-full [&>div]:!rounded-none [&>div]:!border-0">
              <LeafletMapCanvas
                cities={cities}
                selectedLocationId={selectedLocation.id}
                onSelectLocation={onSelectLocation}
              />
            </div>

            {/* Subtle Floating Bottom Provenance Legend */}
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-[400] flex flex-wrap items-center justify-between gap-2">
              <div className="pointer-events-auto atmosyn-glass border border-theme-border/90 rounded-xl px-3.5 py-2 text-[11px] text-theme-muted flex flex-wrap items-center gap-3">
                <span className="font-semibold text-[#F3F1FA]">US AQI Scale:</span>
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-emerald-400" />0–50</span>
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-[#FFB547]" />51–100</span>
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-orange-400" />101–150</span>
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-rose-400" />151–200</span>
                <span className="inline-flex items-center gap-1"><span className="h-2 w-2 rounded-full bg-fuchsia-400" />201+</span>
              </div>
              <div className="pointer-events-auto atmosyn-glass border border-theme-border/90 rounded-xl px-3 py-1.5 text-[11px] font-mono text-[#B7A3F5]">
                CAMS Global ~0.4° Model Grid • Not Roadside Sensors
              </div>
            </div>
          </div>
        </div>

        {/* Right Contextual Intelligence Rail */}
        <div className="xl:col-span-4 flex flex-col gap-4">
          {/* Active Location Live Atmospheric Readout */}
          <div
            id="section-summary"
            className="rounded-2xl atmosyn-surface border border-theme-border p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#35D9F2]">
                  Active Location Focus
                </div>
                <h2 className="font-display text-xl font-bold text-[#F3F1FA] mt-0.5">
                  {selectedLocation.display_name}
                </h2>
                <div className="text-xs font-mono text-theme-muted mt-0.5">
                  ID: {selectedLocation.id}
                </div>
              </div>
              <span
                className={`rounded-full border px-3 py-1 text-xs font-bold ${getAqiPillClass(
                  aqiBand
                )}`}
              >
                {isDemoMode
                  ? "DEMO DATA"
                  : viewMode === "loading"
                    ? "Syncing..."
                    : aqiBand ?? "Unavailable"}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-4 rounded-xl bg-[#171329]/90 border border-theme-border p-4">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-theme-muted">
                  US EPA AQI (Model)
                </div>
                <div className="font-display text-4xl font-extrabold text-[#F3F1FA] mt-1">
                  {isDemoMode
                    ? "DEMO"
                    : viewMode === "loading"
                      ? "—"
                      : usAqi !== null
                        ? usAqi
                        : "N/A"}
                </div>
              </div>
              <div className="text-right text-xs space-y-1">
                <div className="text-theme-muted">Observation</div>
                <div className="font-mono font-semibold text-[#35D9F2]">
                  {isLiveOrCached && liveAirQuality?.observation_time
                    ? liveAirQuality.observation_time
                    : isDemoMode
                      ? "Demo Sample"
                      : "Pending"}
                </div>
                <div className="text-[11px] font-mono text-[#B7A3F5]">
                  {liveAirQuality?.provenance.stale_fallback
                    ? "Stale Fallback Active"
                    : liveAirQuality?.provenance.cache_hit
                      ? "Live Cache Hit"
                      : isLiveOrCached
                        ? "Fresh Model Fetch"
                        : "—"}
                </div>
              </div>
            </div>

            {/* Compact Live Pollutant Highlights */}
            <div className="grid grid-cols-3 gap-2.5 text-xs">
              {[
                { label: "PM2.5", m: liveAirQuality?.pm2_5 },
                { label: "PM10", m: liveAirQuality?.pm10 },
                { label: "NO2", m: liveAirQuality?.no2 },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-[#171329]/80 border border-theme-border/80 p-2.5"
                >
                  <div className="text-[10px] font-mono text-theme-muted">{item.label}</div>
                  <div className="font-mono text-sm font-bold text-[#F3F1FA] mt-0.5">
                    {isLiveOrCached && item.m?.status === "available" && item.m.value !== null
                      ? `${item.m.value}`
                      : "—"}
                  </div>
                  <div className="text-[10px] text-theme-muted">µg/m³</div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigateWorkspace("signals")}
                className="flex-1 rounded-xl bg-theme-secondary hover:bg-[#352E59] border border-theme-border px-3 py-2 text-xs font-semibold text-[#F3F1FA] transition-colors"
              >
                Full Signals →
              </button>
              <button
                type="button"
                onClick={() => onNavigateWorkspace("predictive")}
                className="flex-1 rounded-xl bg-theme-secondary hover:bg-[#352E59] border border-theme-border px-3 py-2 text-xs font-semibold text-[#35D9F2] transition-colors"
              >
                24h Forecast →
              </button>
            </div>
          </div>

          {/* 4-City Network Selector List */}
          <div className="rounded-2xl atmosyn-surface border border-theme-border p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#B7A3F5]">
                Monitored African Capitals (4)
              </h3>
              <button
                type="button"
                onClick={() => onNavigateWorkspace("cities")}
                className="text-[11px] font-semibold text-[#35D9F2] hover:underline"
              >
                Compare All →
              </button>
            </div>
            <div
              role="group"
              aria-label="Global Intelligence monitored cities"
              className="grid grid-cols-2 gap-2"
            >
              {cities.map((c) => {
                const selected = c.location.id === selectedLocation.id;
                const val =
                  (c.status === "live-model" || c.status === "stale-cached") &&
                  c.data?.aqi.value !== null
                    ? c.data?.aqi.value
                    : null;
                return (
                  <button
                    key={c.location.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectLocation(c.location.id)}
                    className={`text-left rounded-xl border p-2.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9F2] ${
                      selected
                        ? "bg-[#8057E8]/20 border-[#8057E8] text-[#F3F1FA]"
                        : "bg-[#171329]/80 border-theme-border hover:border-[#B7A3F5]/60 text-theme-muted hover:text-[#F3F1FA]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#F3F1FA] truncate">
                        {c.location.city}
                      </span>
                      <span className="font-mono text-xs font-extrabold text-[#35D9F2]">
                        {isDemoMode ? "DEMO" : val !== null ? val : "—"}
                      </span>
                    </div>
                    <div className="text-[10px] text-theme-muted truncate mt-0.5">
                      {c.location.country}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* One-Click Autonomous Agent Mission Launchers */}
          <div className="rounded-2xl atmosyn-surface border border-[#8057E8]/40 p-4 space-y-2.5">
            <div className="text-[11px] font-mono font-bold uppercase tracking-wider text-[#B7A3F5]">
              Launch Autonomous Agent Mission
            </div>
            <div className="space-y-1.5">
              {quickMissions.map((mission) => (
                <button
                  key={mission}
                  type="button"
                  onClick={() => onLaunchMission(mission)}
                  className="w-full text-left rounded-xl bg-[#171329]/85 hover:bg-[#2A2447] border border-theme-border hover:border-[#35D9F2]/60 px-3 py-2 text-xs text-[#F3F1FA] transition-colors flex items-center justify-between gap-2"
                >
                  <span className="line-clamp-1">{mission}</span>
                  <span className="font-mono text-[11px] text-[#35D9F2] shrink-0">
                    Run →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

