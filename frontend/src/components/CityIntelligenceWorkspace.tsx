"use client";

import React, { useEffect, useState } from "react";
import type { CityMapState } from "@/components/LeafletMapCanvas";
import { fetchHistoricalCityComparison, isRequestCanceledError } from "@/lib/api";
import { HistoricalCityComparisonResponse, LocationOption } from "@/types/dashboard";

export interface CityIntelligenceWorkspaceProps {
  cities: CityMapState[];
  selectedLocation: LocationOption;
  onSelectLocation: (locationId: string) => void;
  isDemoMode: boolean;
  onLaunchMultiCityMission: () => void;
}

export default function CityIntelligenceWorkspace({
  cities,
  selectedLocation,
  onSelectLocation,
  isDemoMode,
  onLaunchMultiCityMission,
}: CityIntelligenceWorkspaceProps) {
  const [days, setDays] = useState<7 | 14 | 30>(7);
  const [comparison, setComparison] = useState<HistoricalCityComparisonResponse | null>(null);
  const [loadingComp, setLoadingComp] = useState<boolean>(false);
  const [compError, setCompError] = useState<string | null>(null);

  useEffect(() => {
    if (isDemoMode) {
      setComparison(null);
      setCompError(null);
      return;
    }
    const controller = new AbortController();
    setLoadingComp(true);
    setCompError(null);

    fetchHistoricalCityComparison(days, { signal: controller.signal })
      .then((res) => {
        if (!controller.signal.aborted) {
          setComparison(res);
          setLoadingComp(false);
        }
      })
      .catch((err) => {
        if (isRequestCanceledError(err) || controller.signal.aborted) return;
        setCompError(
          err instanceof Error ? err.message : "Unable to load 4-city historical comparison."
        );
        setLoadingComp(false);
      });

    return () => controller.abort();
  }, [days, isDemoMode]);

  const rankedLive = [...cities].sort((a, b) => {
    const aVal = a.data?.aqi.value ?? 9999;
    const bVal = b.data?.aqi.value ?? 9999;
    return aVal - bVal;
  });

  const maxLiveAqi = Math.max(
    100,
    ...cities.map((c) => c.data?.aqi.value ?? 0)
  );

  return (
    <section
      id="workspace-cities"
      aria-labelledby="heading-city-intelligence"
      className="space-y-6"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6D42D8]/15 border border-[#8057E8]/45 px-3 py-1 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#B7A3F5]">
            Regional Benchmarking
          </span>
          <h1
            id="heading-city-intelligence"
            className="font-display text-2xl sm:text-3xl font-bold text-[#F3F1FA]"
          >
            City Intelligence — Lagos, Abuja, Nairobi &amp; Accra
          </h1>
          <p className="text-sm text-theme-muted max-w-3xl">
            Side-by-side live CAMS Global AQI ranking, pollutant profile matrix, and multi-day historical baselines across all four monitored African capitals.
          </p>
        </div>

        <button
          type="button"
          onClick={onLaunchMultiCityMission}
          className="rounded-xl bg-[#6D42D8] hover:bg-[#9470F2] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#F3F1FA] transition-colors shrink-0"
        >
          Run 4-City AI Comparison →
        </button>
      </div>

      {/* Comparative Live AQI Horizontal Bar Ranking */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 rounded-2xl atmosyn-surface border border-theme-border p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F3F1FA]">
                Live US AQI Comparative Ranking
              </h2>
              <p className="text-xs text-theme-muted">
                Sorted from lowest (cleanest) to highest modeled US AQI. Click any city to make it active.
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#35D9F2]">
              CAMS Global Live Batch
            </span>
          </div>

          <div className="space-y-3">
            {rankedLive.map((cityState, idx) => {
              const aqi =
                (cityState.status === "live-model" || cityState.status === "stale-cached") &&
                cityState.data?.aqi.value !== null
                  ? cityState.data?.aqi.value ?? null
                  : null;
              const pct = aqi !== null ? Math.max(8, Math.round((aqi / maxLiveAqi) * 100)) : 0;
              const isSelected = cityState.location.id === selectedLocation.id;

              return (
                <button
                  key={cityState.location.id}
                  type="button"
                  onClick={() => onSelectLocation(cityState.location.id)}
                  className={`w-full text-left rounded-xl border p-3.5 transition-all ${
                    isSelected
                      ? "bg-[#6D42D8]/20 border-[#8057E8]"
                      : "bg-[#171329]/80 border-theme-border hover:border-[#35D9F2]/50"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5">
                      <span className="h-6 w-6 rounded-lg bg-[#211C39] border border-theme-border flex items-center justify-center font-mono text-xs font-bold text-[#B7A3F5]">
                        #{idx + 1}
                      </span>
                      <div>
                        <span className="text-sm font-bold text-[#F3F1FA]">
                          {cityState.location.display_name}
                        </span>
                        <span className="ml-2 text-[11px] font-mono text-theme-muted">
                          {cityState.data?.observation_time ?? "Syncing"}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-display text-lg font-extrabold text-[#35D9F2]">
                        {isDemoMode ? "DEMO" : aqi !== null ? aqi : "N/A"}
                      </span>
                      <span className="ml-1.5 text-xs text-theme-muted">
                        {cityState.data?.aqi.band ?? ""}
                      </span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-[#120F22] overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-gradient-to-r from-[#8057E8] via-[#35D9F2] to-[#B7A3F5]"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4-City Historical Mean Benchmark */}
        <div className="xl:col-span-5 rounded-2xl atmosyn-surface border border-theme-border p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-bold text-[#F3F1FA]">
                Historical Period Mean ({days}d)
              </h2>
              <p className="text-xs text-theme-muted">
                Sequential fault-isolated comparison from SQLite/Turso + CAMS.
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-xl bg-[#171329] border border-theme-border p-1">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setDays(d)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-mono font-bold transition-colors ${
                    days === d
                      ? "bg-[#6D42D8] text-[#F3F1FA]"
                      : "text-theme-muted hover:text-[#F3F1FA]"
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>

          {isDemoMode ? (
            <div className="rounded-xl bg-[#171329]/80 border border-[#FFB547]/40 p-4 text-xs text-[#FFB547]">
              Demo Mode active — live 4-city historical comparison requests are paused.
            </div>
          ) : loadingComp ? (
            <div className="rounded-xl bg-[#171329]/80 border border-theme-border p-6 text-center text-xs text-theme-muted">
              Loading {days}-day 4-city historical baselines...
            </div>
          ) : compError ? (
            <div className="rounded-xl bg-[#171329]/80 border border-rose-500/40 p-4 text-xs text-rose-200">
              {compError}
            </div>
          ) : comparison ? (
            <div className="space-y-2.5">
              {comparison.cities.map((c) => (
                <div
                  key={c.location.id}
                  className="rounded-xl bg-[#171329]/85 border border-theme-border p-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-bold text-[#F3F1FA]">{c.location.display_name}</div>
                    <div className="text-[11px] font-mono text-theme-muted">
                      Completeness: {c.period_summary?.completeness_percent ?? 0}%
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-sm font-bold text-[#35D9F2]">
                      Avg {c.period_summary?.avg_us_aqi ?? "N/A"} AQI
                    </div>
                    <div className="text-[11px] text-[#B7A3F5]">
                      Peak {c.period_summary?.max_us_aqi ?? "N/A"}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/* Multi-Pollutant Comparative Matrix Table */}
      <div className="rounded-2xl atmosyn-surface border border-theme-border overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-theme-border bg-[#1B1633]/90 text-[11px] font-mono uppercase tracking-wider text-[#B7A3F5]">
              <th scope="col" className="py-3.5 px-4">City</th>
              <th scope="col" className="py-3.5 px-3">US AQI</th>
              <th scope="col" className="py-3.5 px-3">PM2.5</th>
              <th scope="col" className="py-3.5 px-3">PM10</th>
              <th scope="col" className="py-3.5 px-3">NO2</th>
              <th scope="col" className="py-3.5 px-3">O3</th>
              <th scope="col" className="py-3.5 px-3">SO2</th>
              <th scope="col" className="py-3.5 px-4">Observation</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-theme-border/60 font-mono">
            {cities.map((c) => {
              const d = c.data;
              return (
                <tr key={c.location.id} className="hover:bg-[#2A2447]/35">
                  <th scope="row" className="py-3 px-4 font-sans font-bold text-[#F3F1FA]">
                    {c.location.display_name}
                  </th>
                  <td className="py-3 px-3 font-bold text-[#35D9F2]">
                    {isDemoMode ? "DEMO" : d?.aqi.value ?? "—"}
                  </td>
                  <td className="py-3 px-3 text-[#F3F1FA]">{d?.pm2_5.value ?? "—"}</td>
                  <td className="py-3 px-3 text-[#F3F1FA]">{d?.pm10.value ?? "—"}</td>
                  <td className="py-3 px-3 text-[#F3F1FA]">{d?.no2.value ?? "—"}</td>
                  <td className="py-3 px-3 text-[#F3F1FA]">{d?.o3.value ?? "—"}</td>
                  <td className="py-3 px-3 text-[#F3F1FA]">{d?.so2.value ?? "—"}</td>
                  <td className="py-3 px-4 text-xs text-theme-muted">
                    {d?.observation_time ?? "Unavailable"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

