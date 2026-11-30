"use client";

import React from "react";
import { LocationOption } from "@/types/dashboard";

interface EnvironmentalDomainsSectionProps {
  activeLocation: LocationOption;
  isLiveOrCached: boolean;
  usAqi: number | null;
  aqiBand: string | null;
  observationTime: string | null;
  onNavigateToSection: (sectionId: string, navId?: string) => void;
}

interface DomainModuleCardSpec {
  id: string;
  title: string;
  status: "operational" | "planned";
  statusBadge: string;
  providerLabel: string;
  description: string;
  liveTelemetrySummary: string;
  targetSectionId?: string;
  targetNavId?: string;
  actionLabel?: string;
}

/**
 * C. Environmental Intelligence Modules Registry (#section-domains).
 *
 * Clearly distinguishes operational modules backed by verified FastAPI + Open-Meteo CAMS Global
 * and SQLite persistence from planned modules without live data integrations.
 * Never fabricates measurements or charts for planned modules.
 */
export default function EnvironmentalDomainsSection({
  activeLocation,
  isLiveOrCached,
  usAqi,
  aqiBand,
  observationTime,
  onNavigateToSection,
}: EnvironmentalDomainsSectionProps) {
  const modules: DomainModuleCardSpec[] = [
    {
      id: "domain-air-quality",
      title: "1. Air Quality Intelligence",
      status: "operational",
      statusBadge: "OPERATIONAL • CAMS GLOBAL",
      providerLabel: "Open-Meteo Air Quality API (CAMS Global ~45 km)",
      description:
        "Real-time atmospheric composition estimates across US EPA AQI, PM2.5, PM10, NO2, O3, and SO2 with future-only 24-hour forecast horizons and WHO guideline references.",
      liveTelemetrySummary:
        isLiveOrCached && usAqi !== null
          ? `${activeLocation.display_name}: US AQI ${usAqi} (${aqiBand ?? "Classified"}) observed at ${observationTime ?? "synced"}`
          : `Active target: ${activeLocation.display_name} (${activeLocation.id}) • 5 monitored pollutants + 24h forecast`,
      targetSectionId: "section-summary",
      targetNavId: "overview",
      actionLabel: "Inspect Air Quality Telemetry",
    },
    {
      id: "domain-risk-intelligence",
      title: "2. Environmental Risk Intelligence",
      status: "operational",
      statusBadge: "OPERATIONAL • DETERMINISTIC ENGINE",
      providerLabel: "FastAPI Predictive Risk & Window Engine",
      description:
        "Deterministic evaluation of 24-hour Peak Forecast Risk, contiguous elevated-risk windows (US AQI ≥ 101), single-hour spikes, comparatively favorable windows, and OLS trend slopes.",
      liveTelemetrySummary:
        "Evaluates 24-hour forecast horizon completeness, risk category distribution, and evidence-backed activity windows without fabricated composite scores.",
      targetSectionId: "section-intelligence",
      targetNavId: "intelligence",
      actionLabel: "Open Risk & Window Analysis",
    },
    {
      id: "domain-historical-trends",
      title: "3. Historical Environmental Trends",
      status: "operational",
      statusBadge: "OPERATIONAL • SQLITE + CAMS",
      providerLabel: "Local SQLite WAL Store + Open-Meteo Historical Series",
      description:
        "Timezone-aware 7-day, 14-day, and 30-day daily aggregations, 7-day hourly series, and fault-isolated 4-city comparison charts with strict completeness and gap preservation.",
      liveTelemetrySummary:
        "Supports single-city longitudinal analysis and 4-city regional comparison across Lagos, Abuja, Nairobi, and Accra.",
      targetSectionId: "section-history",
      targetNavId: "history",
      actionLabel: "Explore 7d / 14d / 30d Trends",
    },
    {
      id: "domain-location-insights",
      title: "4. Location-Based Environmental Insights",
      status: "operational",
      statusBadge: "OPERATIONAL • 4 CANONICAL CITIES",
      providerLabel: "Interactive Africa Spatial Observatory",
      description:
        "Synchronized spatial intelligence across Lagos (Nigeria), Abuja (Nigeria), Nairobi (Kenya), and Accra (Ghana) with grid-cell coordinate provenance and zero GPS tracking.",
      liveTelemetrySummary: `Active coordinates: ${activeLocation.latitude.toFixed(4)}°, ${activeLocation.longitude.toFixed(4)}° (${activeLocation.timezone})`,
      targetSectionId: "section-map",
      targetNavId: "map",
      actionLabel: "Open Spatial Intelligence Map",
    },
    {
      id: "domain-weather-atmospheric",
      title: "5. Weather and Atmospheric Conditions",
      status: "planned",
      statusBadge: "PLANNED • NO LIVE PROVIDER CONNECTED",
      providerLabel: "Planned Meteorological Dispersion Integration",
      description:
        "Future module for boundary-layer meteorology (ambient temperature, wind speed/direction, relative humidity, and precipitation washout) to contextualize pollutant dispersion.",
      liveTelemetrySummary:
        "Module Status: Not connected in current backend. ATMOSYN displays no meteorological readings so unverified numbers are never mixed with CAMS Global air quality.",
    },
    {
      id: "domain-climate-intelligence",
      title: "6. Climate Intelligence",
      status: "planned",
      statusBadge: "PLANNED • NO LIVE PROVIDER CONNECTED",
      providerLabel: "Planned Seasonal & Multi-Year Anomaly Module",
      description:
        "Future module for long-term seasonal atmospheric baselines (e.g., multi-year Harmattan dust transport anomalies and urban emission trajectory benchmarks).",
      liveTelemetrySummary:
        "Module Status: Planned architecture slot. Current historical analysis is strictly bounded to verified 7-day, 14-day, and 30-day CAMS Global records.",
    },
  ];

  return (
    <section
      id="section-domains"
      aria-labelledby="heading-environmental-domains"
      className="rounded-2xl atmosyn-surface border border-theme-border p-6 sm:p-8 space-y-5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-theme-border pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <span className="rounded bg-[#8057E8]/20 border border-[#8057E8]/50 px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider text-[#B7A3F5]">
              Extensible Platform Architecture
            </span>
            <span className="rounded bg-[#171329] border border-theme-border px-2.5 py-0.5 text-xs font-mono text-[#35D9F2]">
              4 Operational • 2 Planned
            </span>
          </div>
          <h2
            id="heading-environmental-domains"
            className="font-display text-xl sm:text-2xl font-bold text-[#F3F1FA]"
          >
            Environmental Intelligence Modules Registry
          </h2>
          <p className="text-xs sm:text-sm text-theme-muted mt-1 max-w-4xl">
            ATMOSYN separates operational environmental domains backed by
            verified FastAPI and Open-Meteo CAMS Global integrations from
            planned domain slots. Planned domains never display simulated or
            fabricated live measurements.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {modules.map((mod) => {
          const isOperational = mod.status === "operational";
          return (
            <article
              key={mod.id}
              data-testid={mod.id}
              className={`rounded-xl border p-5 flex flex-col justify-between transition-colors ${
                isOperational
                  ? "bg-[#171329]/90 border-theme-border hover:border-[#8057E8]/70"
                  : "bg-[#171329]/55 border-theme-border/70"
              }`}
            >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider font-mono ${
                      isOperational
                        ? "bg-emerald-500/15 border-emerald-400/45 text-emerald-300"
                        : "bg-[#211C39] border-theme-border text-theme-muted"
                    }`}
                  >
                    {mod.statusBadge}
                  </span>
                </div>

                <h3 className="font-display text-base font-bold text-[#F3F1FA]">
                  {mod.title}
                </h3>

                <p className="text-[11px] font-mono text-[#35D9F2]">
                  {mod.providerLabel}
                </p>

                <p className="text-xs sm:text-sm text-theme-muted leading-relaxed">
                  {mod.description}
                </p>
              </div>

              <div className="mt-4 pt-3.5 border-t border-theme-border space-y-3">
                <p className="text-xs text-[#F3F1FA]/90 leading-snug font-mono">
                  {mod.liveTelemetrySummary}
                </p>

                {isOperational && mod.targetSectionId && mod.actionLabel ? (
                  <button
                    type="button"
                    onClick={() =>
                      onNavigateToSection(mod.targetSectionId!, mod.targetNavId)
                    }
                    className="w-full rounded-lg bg-[#2A2447] border border-[#8057E8]/45 px-3 py-2 text-xs font-bold text-[#F3F1FA] hover:bg-[#8057E8] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9F2] transition-colors"
                  >
                    {mod.actionLabel}
                  </button>
                ) : (
                  <div className="w-full rounded-lg bg-[#211C39] border border-theme-border px-3 py-2 text-center text-[11px] font-semibold text-theme-muted">
                    Planned Domain Slot — Integration Not Enabled
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

