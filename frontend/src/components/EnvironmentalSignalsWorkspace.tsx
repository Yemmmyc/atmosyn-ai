"use client";

import React from "react";
import EnvironmentalDomainsSection from "@/components/EnvironmentalDomainsSection";
import { AirQualityResponse, AqiBand, LocationOption, PollutantStatus } from "@/types/dashboard";

interface SignalCardSpec {
  code: "PM2.5" | "PM10" | "NO2" | "O3" | "SO2";
  name: string;
  value: number | null;
  unit: string;
  status: PollutantStatus | "Loading" | "Demo Excluded" | "Unavailable";
  whoRef: number;
  whoLabel: string;
  sourceHint: string;
}

const POLLUTANT_META: Record<
  "PM2.5" | "PM10" | "NO2" | "O3" | "SO2",
  { whoRef: number; whoLabel: string; sourceHint: string; thresholds: [number, number, number] }
> = {
  "PM2.5": {
    whoRef: 15,
    whoLabel: "WHO 24h ref: 15 µg/m³",
    sourceHint: "Vehicular exhaust, diesel generators, urban combustion aerosols",
    thresholds: [15, 35, 55],
  },
  PM10: {
    whoRef: 45,
    whoLabel: "WHO 24h ref: 45 µg/m³",
    sourceHint: "Resuspended road dust, Harmattan / regional dust transport",
    thresholds: [45, 100, 150],
  },
  NO2: {
    whoRef: 25,
    whoLabel: "WHO 24h ref: 25 µg/m³",
    sourceHint: "High-temperature urban traffic and power generation combustion",
    thresholds: [25, 50, 100],
  },
  O3: {
    whoRef: 100,
    whoLabel: "WHO 8h peak ref: 100 µg/m³",
    sourceHint: "Daytime photochemical ozone formed under solar radiation",
    thresholds: [60, 100, 140],
  },
  SO2: {
    whoRef: 40,
    whoLabel: "WHO 24h ref: 40 µg/m³",
    sourceHint: "Sulphur-bearing fuel combustion and industrial point sources",
    thresholds: [20, 40, 80],
  },
};

function classifyLevel(
  code: "PM2.5" | "PM10" | "NO2" | "O3" | "SO2",
  value: number | null
): PollutantStatus | "Unavailable" {
  if (value === null || Number.isNaN(value)) return "Unavailable";
  const [low, mod, elev] = POLLUTANT_META[code].thresholds;
  if (value <= low) return "Low";
  if (value <= mod) return "Moderate";
  if (value <= elev) return "Elevated";
  return "High";
}

function getLevelStyle(
  level: PollutantStatus | "Loading" | "Demo Excluded" | "Unavailable"
): string {
  switch (level) {
    case "Low":
      return "bg-emerald-500/15 text-emerald-300 border-emerald-400/40";
    case "Moderate":
      return "bg-[#FFB547]/15 text-[#FFB547] border-[#FFB547]/45";
    case "Elevated":
      return "bg-orange-500/15 text-orange-300 border-orange-400/45";
    case "High":
      return "bg-rose-500/15 text-rose-300 border-rose-400/45";
    case "Loading":
      return "bg-[#35D9F2]/15 text-[#35D9F2] border-[#35D9F2]/40";
    case "Demo Excluded":
      return "bg-[#FFB547]/15 text-[#FFB547] border-[#FFB547]/40";
    default:
      return "bg-theme-secondary text-theme-muted border-theme-border";
  }
}

export interface EnvironmentalSignalsWorkspaceProps {
  selectedLocation: LocationOption;
  liveAirQuality: AirQualityResponse | null;
  viewMode: "loading" | "live-model" | "stale-cached" | "unavailable" | "demo-fallback";
  onNavigateWorkspace: (workspaceId: string) => void;
}

export default function EnvironmentalSignalsWorkspace({
  selectedLocation,
  liveAirQuality,
  viewMode,
  onNavigateWorkspace,
}: EnvironmentalSignalsWorkspaceProps) {
  const isLiveOrCached = viewMode === "live-model" || viewMode === "stale-cached";
  const isDemo = viewMode === "demo-fallback";
  const isLoading = viewMode === "loading";

  const signalCards: SignalCardSpec[] = (
    [
      { code: "PM2.5" as const, name: "Fine Particulate Matter", m: liveAirQuality?.pm2_5 },
      { code: "PM10" as const, name: "Coarse Particulate Matter", m: liveAirQuality?.pm10 },
      { code: "NO2" as const, name: "Nitrogen Dioxide", m: liveAirQuality?.no2 },
      { code: "O3" as const, name: "Ground-Level Ozone", m: liveAirQuality?.o3 },
      { code: "SO2" as const, name: "Sulphur Dioxide", m: liveAirQuality?.so2 },
    ]
  ).map(({ code, name, m }) => {
    const meta = POLLUTANT_META[code];
    if (isLoading) {
      return {
        code,
        name,
        value: null,
        unit: "µg/m³",
        status: "Loading",
        whoRef: meta.whoRef,
        whoLabel: meta.whoLabel,
        sourceHint: meta.sourceHint,
      };
    }
    if (isDemo) {
      return {
        code,
        name,
        value: null,
        unit: "µg/m³",
        status: "Demo Excluded",
        whoRef: meta.whoRef,
        whoLabel: meta.whoLabel,
        sourceHint: meta.sourceHint,
      };
    }
    const val = isLiveOrCached && m?.status === "available" ? m.value : null;
    return {
      code,
      name,
      value: val,
      unit: m?.unit ?? "µg/m³",
      status: classifyLevel(code, val),
      whoRef: meta.whoRef,
      whoLabel: meta.whoLabel,
      sourceHint: meta.sourceHint,
    };
  });

  const usAqi =
    isLiveOrCached && liveAirQuality?.aqi.status === "available"
      ? liveAirQuality.aqi.value
      : null;
  const aqiBand: AqiBand | null =
    isLiveOrCached && liveAirQuality?.aqi.status === "available"
      ? liveAirQuality.aqi.band
      : null;

  return (
    <section
      id="workspace-signals"
      aria-labelledby="heading-environmental-signals"
      className="space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#35D9F2]/15 border border-[#35D9F2]/40 px-3 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#35D9F2]">
            Environmental Signals &amp; Provenance
          </span>
          <h1
            id="heading-environmental-signals"
            className="font-display text-2xl sm:text-3xl font-bold text-[#F3F1FA]"
          >
            Live Atmospheric Signals — {selectedLocation.display_name}
          </h1>
          <p className="text-sm text-theme-muted max-w-3xl">
            Normalized Copernicus CAMS Global pollutant concentrations with WHO reference benchmarks, retrieval timestamps, and cache freshness indicators.
          </p>
        </div>

        <div className="rounded-xl atmosyn-surface border border-theme-border px-4 py-2.5 text-xs font-mono space-y-0.5 shrink-0">
          <div className="text-[#B7A3F5]">
            Obs: <span className="text-[#F3F1FA]">{liveAirQuality?.observation_time ?? "Unavailable"}</span>
          </div>
          <div className="text-theme-muted">
            Retrieved: <span className="text-[#35D9F2]">{liveAirQuality?.retrieval_time ?? "Pending"}</span>
          </div>
        </div>
      </div>

      {/* Provenance & Freshness Telemetry Strip */}
      <div
        id="section-provenance"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5"
      >
        <div className="rounded-2xl atmosyn-surface border border-theme-border p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase text-theme-muted">Data Origin</div>
          <div className="text-sm font-bold text-[#F3F1FA]">
            {isDemo
              ? "DEMO / SAMPLE (Not Live)"
              : liveAirQuality?.provenance.stale_fallback
                ? "Stale Cached Model Fallback"
                : isLiveOrCached
                  ? "Open-Meteo CAMS Global"
                  : "Data Unavailable"}
          </div>
          <div className="text-[11px] text-theme-muted">
            Not Physical Roadside Sensor Telemetry
          </div>
        </div>

        <div className="rounded-2xl atmosyn-surface border border-theme-border p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase text-theme-muted">Spatial &amp; Temporal Grid</div>
          <div className="text-sm font-bold text-[#35D9F2]">~0.4° (~45 km) • 3h → 1h</div>
          <div className="text-[11px] text-theme-muted">
            Native 3-hourly CAMS interpolated to 1-hour steps
          </div>
        </div>

        <div className="rounded-2xl atmosyn-surface border border-theme-border p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase text-theme-muted">Cache Freshness</div>
          <div className="text-sm font-bold text-[#B7A3F5]">
            {isDemo
              ? "Paused (Demo Mode)"
              : liveAirQuality?.provenance.stale_fallback
                ? "Bounded Stale Fallback (≤3h)"
                : liveAirQuality?.provenance.cache_hit
                  ? "Live Cache Hit (Default TTL: 300s)"
                  : isLiveOrCached
                    ? "Fresh Upstream Fetch"
                    : "Unavailable"}
          </div>
          <div className="text-[11px] text-theme-muted">
            Single-flight TTL cache + concurrency gate
          </div>
        </div>

        <div className="rounded-2xl atmosyn-surface border border-theme-border p-4 space-y-1">
          <div className="text-[11px] font-mono uppercase text-theme-muted">Provider Attribution</div>
          <div className="text-sm font-bold text-[#F3F1FA]">Open-Meteo.com</div>
          <div className="text-[11px] text-theme-muted">
            Copernicus Atmosphere Monitoring Service
          </div>
        </div>
      </div>

      {/* Pollutant Breakdown Table / Matrix (Distinct Layout from Card Grid) */}
      <div
        id="section-pollutants"
        className="rounded-2xl atmosyn-surface border border-theme-border overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-theme-border flex flex-wrap items-center justify-between gap-2 bg-[#1B1633]/80">
          <div>
            <h2 className="font-display text-lg font-bold text-[#F3F1FA]">
              Atmospheric Pollutant Breakdown (5 Monitored Species)
            </h2>
            <p className="text-xs text-theme-muted">
              Relative bar scale compares live concentration against WHO guideline reference thresholds.
            </p>
          </div>
          <span className="rounded-lg bg-[#171329] border border-theme-border px-3 py-1 text-xs font-mono text-[#35D9F2]">
            US AQI: {usAqi !== null ? `${usAqi} (${aqiBand ?? ""})` : isDemo ? "DEMO" : "Unavailable"}
          </span>
        </div>

        <div className="divide-y divide-theme-border/70">
          {signalCards.map((sig) => {
            const ratioPct =
              sig.value !== null
                ? Math.min(100, Math.max(6, Math.round((sig.value / (sig.whoRef * 2.5)) * 100)))
                : 0;
            return (
              <article
                key={sig.code}
                aria-label={`${sig.code} measurement card`}
                className="p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center hover:bg-[#2A2447]/40 transition-colors"
              >
                <div className="lg:col-span-3 flex items-center gap-3">
                  <div className="h-11 w-14 rounded-xl bg-[#171329] border border-[#8057E8]/40 flex items-center justify-center font-mono text-sm font-extrabold text-[#B7A3F5] shrink-0">
                    {sig.code}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-[#F3F1FA]">{sig.name}</div>
                    <div className="text-xs text-theme-muted">{sig.whoLabel}</div>
                  </div>
                </div>

                <div className="lg:col-span-2">
                  <div className="font-display text-2xl font-extrabold text-[#F3F1FA]">
                    {sig.value !== null ? sig.value : isDemo ? "Demo Sample" : "—"}
                    {sig.value !== null && (
                      <span className="text-xs font-mono font-normal text-theme-muted ml-1">
                        {sig.unit}
                      </span>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-semibold ${getLevelStyle(
                        sig.status
                      )}`}
                    >
                      {sig.status}
                    </span>
                    <span className="font-mono text-theme-muted">
                      {sig.value !== null
                        ? `${Math.round((sig.value / sig.whoRef) * 100)}% of WHO ref`
                        : "—"}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-[#171329] overflow-hidden border border-theme-border/60">
                    <div
                      style={{ width: `${ratioPct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#8057E8] to-[#35D9F2] transition-all"
                    />
                  </div>
                </div>

                <div className="lg:col-span-4 text-xs text-theme-muted leading-relaxed">
                  {sig.sourceHint}
                </div>
              </article>
            );
          })}
        </div>
      </div>

      {/* 6-Domain Environmental Intelligence Registry (4 Operational • 2 Planned) */}
      <EnvironmentalDomainsSection
        activeLocation={selectedLocation}
        isLiveOrCached={isLiveOrCached}
        usAqi={usAqi}
        aqiBand={aqiBand}
        observationTime={liveAirQuality?.observation_time ?? null}
        onNavigateToSection={(sectionId) => {
          if (sectionId === "section-intelligence") onNavigateWorkspace("predictive");
          else if (sectionId === "section-history") onNavigateWorkspace("historical");
          else if (sectionId === "section-map") onNavigateWorkspace("global");
          else onNavigateWorkspace("signals");
        }}
      />
    </section>
  );
}

