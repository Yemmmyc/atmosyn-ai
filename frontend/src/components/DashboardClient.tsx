"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import AssistantPanel from "@/components/AssistantPanel";
import AtmosynLogo from "@/components/AtmosynLogo";
import CityIntelligenceWorkspace from "@/components/CityIntelligenceWorkspace";
import EnvironmentalSignalsWorkspace from "@/components/EnvironmentalSignalsWorkspace";
import GlobalIntelligenceWorkspace from "@/components/GlobalIntelligenceWorkspace";
import HistoricalTrendsSection from "@/components/HistoricalTrendsSection";
import IntelligenceReportsWorkspace, {
  type SessionInvestigationEntry,
} from "@/components/IntelligenceReportsWorkspace";
import type { CityMapState } from "@/components/LeafletMapCanvas";
import PredictiveIntelligenceSection from "@/components/PredictiveIntelligenceSection";
import {
  fetchBackendHealth,
  fetchLiveAirQuality,
  isRequestCanceledError,
} from "@/lib/api";
import { FALLBACK_LOCATIONS } from "@/lib/demoFallback";
import { AirQualityResponse, HealthResponse } from "@/types/dashboard";

export type WorkspaceId =
  | "global"
  | "mission"
  | "signals"
  | "predictive"
  | "historical"
  | "cities"
  | "reports";

type ViewMode =
  | "loading"
  | "live-model"
  | "stale-cached"
  | "unavailable"
  | "demo-fallback";

const WORKSPACES: Array<{
  id: WorkspaceId;
  label: string;
  shortLabel: string;
  hash: string;
}> = [
    { id: "global", label: "Global Intelligence", shortLabel: "Global", hash: "#workspace-global" },
    { id: "mission", label: "AI Mission Control", shortLabel: "AI Mission", hash: "#workspace-mission" },
    { id: "signals", label: "Environmental Signals", shortLabel: "Signals", hash: "#workspace-signals" },
    { id: "predictive", label: "Predictive Intelligence", shortLabel: "Predictive", hash: "#workspace-predictive" },
    { id: "historical", label: "Historical Intelligence", shortLabel: "Historical", hash: "#workspace-historical" },
    { id: "cities", label: "City Intelligence", shortLabel: "Cities", hash: "#workspace-cities" },
    { id: "reports", label: "Intelligence Reports", shortLabel: "Reports", hash: "#workspace-reports" },
  ];

function resolveWorkspaceFromHash(hash: string): WorkspaceId | null {
  const cleaned = hash.replace(/^#/, "").trim().toLowerCase();
  const match = WORKSPACES.find(
    (w) => w.hash.slice(1) === cleaned || w.id === cleaned
  );
  return match ? match.id : null;
}

export default function DashboardClient() {
  const [activeWorkspace, setActiveWorkspace] = useState<WorkspaceId>("global");
  const [selectedLocationId, setSelectedLocationId] = useState<string>("lagos-ng");
  const [viewMode, setViewMode] = useState<ViewMode>("loading");
  const [liveAirQuality, setLiveAirQuality] = useState<AirQualityResponse | null>(null);
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isRefreshingAllCities, setIsRefreshingAllCities] = useState<boolean>(false);
  const [sessionReports, setSessionReports] = useState<SessionInvestigationEntry[]>([]);
  const [externalObjectiveRequest, setExternalObjectiveRequest] = useState<{
    id: number;
    objective: string;
  } | null>(null);

  const [cityStates, setCityStates] = useState<Record<string, CityMapState>>(() => {
    const init: Record<string, CityMapState> = {};
    for (const loc of FALLBACK_LOCATIONS) {
      init[loc.id] = {
        location: loc,
        status: "loading",
        data: null,
        errorMessage: null,
      };
    }
    return init;
  });

  const requestSeqRef = useRef<number>(0);
  const abortControllerRef = useRef<AbortController | null>(null);
  const allCitiesAbortRef = useRef<AbortController | null>(null);
  const lastKnownByLocationRef = useRef<Record<string, AirQualityResponse>>({});
  const isDemoModeRef = useRef<boolean>(false);

  const selectedLocation =
    FALLBACK_LOCATIONS.find((l) => l.id === selectedLocationId) ??
    FALLBACK_LOCATIONS[0];

  const isDemoMode = viewMode === "demo-fallback";
  const isLiveOrCached = viewMode === "live-model" || viewMode === "stale-cached";

  const navigateWorkspace = useCallback((workspaceId: WorkspaceId) => {
    setActiveWorkspace(workspaceId);
    if (typeof window !== "undefined") {
      const target = WORKSPACES.find((w) => w.id === workspaceId);
      if (target) {
        window.history.replaceState(null, "", target.hash);
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, []);

  // Sync URL hash on initial load & hashchange
  useEffect(() => {
    if (typeof window === "undefined") return;
    const fromHash = resolveWorkspaceFromHash(window.location.hash);
    if (fromHash) {
      setActiveWorkspace(fromHash);
    }
    const onHashChange = () => {
      const next = resolveWorkspaceFromHash(window.location.hash);
      if (next) setActiveWorkspace(next);
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  const loadLiveLocationData = useCallback(async (locationId: string) => {
    isDemoModeRef.current = false;
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    const controller = new AbortController();
    abortControllerRef.current = controller;

    requestSeqRef.current += 1;
    const currentSeq = requestSeqRef.current;

    setViewMode("loading");
    setErrorMessage(null);
    setLiveAirQuality((prev) => (prev?.location.id === locationId ? prev : null));

    const [healthResult, liveResult] = await Promise.allSettled([
      fetchBackendHealth(controller.signal),
      fetchLiveAirQuality(locationId, controller.signal),
    ]);

    if (currentSeq !== requestSeqRef.current || controller.signal.aborted) {
      return;
    }

    if (healthResult.status === "fulfilled") {
      setHealth(healthResult.value);
    } else if (!isRequestCanceledError(healthResult.reason)) {
      setHealth(null);
    }

    if (liveResult.status === "fulfilled") {
      const payload = liveResult.value;
      lastKnownByLocationRef.current[locationId] = payload;
      setLiveAirQuality(payload);

      const isStale = payload.provenance.stale_fallback === true;
      setCityStates((prev) => ({
        ...prev,
        [locationId]: {
          location: payload.location,
          status: isStale ? "stale-cached" : "live-model",
          data: payload,
          errorMessage: isStale ? payload.provenance.fallback_reason ?? null : null,
        },
      }));

      if (isStale) {
        setErrorMessage(
          payload.provenance.fallback_reason ??
          "Upstream Open-Meteo provider is temporarily unavailable; displaying previously retrieved cached data."
        );
        setViewMode("stale-cached");
      } else {
        setErrorMessage(null);
        setViewMode("live-model");
      }
      return;
    }

    if (isRequestCanceledError(liveResult.reason)) return;

    const errText =
      liveResult.reason instanceof Error
        ? liveResult.reason.message
        : "Unable to retrieve live Open-Meteo air quality data.";

    const cached = lastKnownByLocationRef.current[locationId];
    if (cached) {
      setLiveAirQuality(cached);
      setErrorMessage(errText);
      setViewMode("stale-cached");
    } else {
      setLiveAirQuality(null);
      setErrorMessage(errText);
      setViewMode("unavailable");
    }
  }, []);

  const fetchAllCitiesGrid = useCallback(async () => {
    if (isDemoModeRef.current) return;
    if (allCitiesAbortRef.current) {
      allCitiesAbortRef.current.abort();
    }
    const controller = new AbortController();
    allCitiesAbortRef.current = controller;
    setIsRefreshingAllCities(true);

    // Fetch sequentially so backend single-request 4-city batch warming populates cache without bursts
    for (const loc of FALLBACK_LOCATIONS) {
      if (controller.signal.aborted || isDemoModeRef.current) break;
      try {
        const data = await fetchLiveAirQuality(loc.id, controller.signal);
        if (controller.signal.aborted || isDemoModeRef.current) break;
        const isStale = data.provenance.stale_fallback === true;
        lastKnownByLocationRef.current[loc.id] = data;
        setCityStates((prev) => ({
          ...prev,
          [loc.id]: {
            location: loc,
            status: isStale ? "stale-cached" : "live-model",
            data,
            errorMessage: isStale ? data.provenance.fallback_reason ?? null : null,
          },
        }));
      } catch (err) {
        if (isRequestCanceledError(err) || controller.signal.aborted) break;
        const msg = err instanceof Error ? err.message : "Live model data unavailable";
        const cached = lastKnownByLocationRef.current[loc.id];
        setCityStates((prev) => ({
          ...prev,
          [loc.id]: cached
            ? { location: loc, status: "stale-cached", data: cached, errorMessage: msg }
            : { location: loc, status: "unavailable", data: null, errorMessage: msg },
        }));
      }
    }

    if (!controller.signal.aborted) {
      setIsRefreshingAllCities(false);
    }
  }, []);

  useEffect(() => {
    if (isDemoModeRef.current) return;
    void loadLiveLocationData(selectedLocationId);
  }, [selectedLocationId, loadLiveLocationData]);

  useEffect(() => {
    if (isDemoMode) {
      if (allCitiesAbortRef.current) allCitiesAbortRef.current.abort();
      setCityStates((prev) => {
        const next: Record<string, CityMapState> = {};
        for (const loc of FALLBACK_LOCATIONS) {
          next[loc.id] = {
            location: loc,
            status: "demo-mode",
            data: prev[loc.id]?.data ?? null,
            errorMessage: null,
          };
        }
        return next;
      });
      return;
    }
    void fetchAllCitiesGrid();
    return () => {
      if (allCitiesAbortRef.current) allCitiesAbortRef.current.abort();
    };
  }, [isDemoMode, fetchAllCitiesGrid]);

  const handleSelectLocation = useCallback((locationId: string) => {
    setSelectedLocationId(locationId);
  }, []);

  const handleActivateDemoMode = () => {
    isDemoModeRef.current = true;
    if (abortControllerRef.current) abortControllerRef.current.abort();
    if (allCitiesAbortRef.current) allCitiesAbortRef.current.abort();
    setViewMode("demo-fallback");
    setErrorMessage(null);
  };

  const handleReturnToLiveMode = () => {
    isDemoModeRef.current = false;
    void loadLiveLocationData(selectedLocationId);
  };

  const handleLaunchMission = useCallback(
    (objective?: string) => {
      navigateWorkspace("mission");
      if (objective && objective.trim().length > 1) {
        setExternalObjectiveRequest({
          id: Date.now(),
          objective: objective.trim(),
        });
      }
    },
    [navigateWorkspace]
  );

  const handleReportGenerated = useCallback((entry: SessionInvestigationEntry) => {
    setSessionReports((prev) => [entry, ...prev]);
  }, []);

  const orderedCities: CityMapState[] = FALLBACK_LOCATIONS.map(
    (loc) =>
      cityStates[loc.id] ?? {
        location: loc,
        status: isDemoMode ? "demo-mode" : "loading",
        data: null,
        errorMessage: null,
      }
  );

  return (
    <div className="min-h-screen flex flex-col bg-theme-main text-theme-text">
      {/* Skip to main workspace link for keyboard accessibility */}
      <a
        href="#main-dashboard"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[1000] focus:rounded-xl focus:bg-[#8057E8] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#F3F1FA]"
      >
        Skip to main workspace content
      </a>

      {/* Top Glassmorphic Geospatial Command Header */}
      <header className="sticky top-0 z-[600] atmosyn-glass border-b border-theme-border/90">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6">
          {/* Primary Identity + Global Location + Provenance Control Row */}
          <div className="py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <AtmosynLogo size={40} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-lg font-extrabold tracking-tight text-[#F3F1FA]">
                    ATMOSYN
                  </span>
                  <span className="hidden sm:inline-block rounded-full bg-[#8057E8]/20 border border-[#8057E8]/50 px-2 py-0.5 text-[10px] font-mono font-bold uppercase text-[#B7A3F5]">
                    Hybrid AI
                  </span>
                </div>
                <p className="text-[11px] text-theme-muted truncate">
                  Environmental Intelligence. Everywhere.
                </p>
              </div>
            </div>

            {/* Global City Selector & Mode Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <label
                  htmlFor="atmosyn-location-select"
                  className="sr-only"
                >
                  Monitored Urban Location
                </label>
                <select
                  id="atmosyn-location-select"
                  aria-label="Monitored Urban Location"
                  value={selectedLocationId}
                  onChange={(e) => handleSelectLocation(e.target.value)}
                  className="rounded-xl bg-[#171329] border border-theme-border px-3 py-2 text-xs sm:text-sm font-semibold text-[#F3F1FA] focus:border-[#35D9F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9F2]"
                >
                  {FALLBACK_LOCATIONS.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.display_name}
                    </option>
                  ))}
                </select>
              </div>

              {isDemoMode ? (
                <button
                  type="button"
                  onClick={handleReturnToLiveMode}
                  className="rounded-xl bg-[#8057E8] hover:bg-[#9470F2] px-3 py-2 text-xs font-bold text-[#F3F1FA] transition-colors"
                >
                  Switch to Live Model Data
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleActivateDemoMode}
                  className="rounded-xl bg-theme-card border border-theme-border hover:border-[#FFB547]/60 px-3 py-2 text-xs font-semibold text-theme-muted hover:text-[#FFB547] transition-colors"
                >
                  Use Demo Data Mode
                </button>
              )}

              <span className="hidden md:inline-flex items-center gap-1.5 rounded-xl bg-[#171329] border border-theme-border px-2.5 py-2 text-[11px] font-mono text-theme-muted">
                <span
                  className={`h-2 w-2 rounded-full ${health?.status === "ok" ? "bg-[#35D9F2]" : "bg-[#FFB547]"
                    }`}
                  aria-hidden="true"
                />
                API: {health?.status === "ok" ? "Online" : "Checking"}
              </span>
            </div>
          </div>

          {/* 7-Workspace Primary Navigation Bar */}
          <nav
            aria-label="ATMOSYN Workspaces"
            className="flex items-center gap-1.5 overflow-x-auto pb-2.5 pt-0.5 no-scrollbar"
          >
            {WORKSPACES.map((ws) => {
              const isActive = activeWorkspace === ws.id;
              return (
                <button
                  key={ws.id}
                  type="button"
                  data-testid={`nav-workspace-${ws.id}`}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => navigateWorkspace(ws.id)}
                  className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9F2] ${isActive
                      ? "bg-[#6D42D8] text-[#F3F1FA] shadow-sm"
                      : "bg-transparent text-theme-muted hover:bg-[#2A2447]/70 hover:text-[#F3F1FA]"
                    }`}
                >
                  <span className="hidden sm:inline">{ws.label}</span>
                  <span className="sm:hidden">{ws.shortLabel}</span>
                  {ws.id === "reports" && sessionReports.length > 0 && (
                    <span className="ml-1.5 rounded-full bg-[#171329]/80 px-1.5 py-0.5 text-[10px] font-mono text-[#35D9F2]">
                      {sessionReports.length}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Compact Data Provenance Disclosure Bar */}
      <div
        role="region"
        aria-label="Environmental data provenance disclosure notice"
        className="border-b border-theme-border/60 bg-[#120F22]/90"
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            {isDemoMode ? (
              <span className="rounded bg-[#FFB547]/20 border border-[#FFB547]/50 px-2 py-0.5 font-mono font-bold text-[#FFB547]">
                DEMO DATA
              </span>
            ) : viewMode === "stale-cached" ? (
              <span className="rounded bg-[#FFB547]/20 border border-[#FFB547]/50 px-2 py-0.5 font-mono font-bold text-[#FFB547]">
                CACHED / STALE MODEL DATA
              </span>
            ) : viewMode === "unavailable" ? (
              <span className="rounded bg-rose-500/20 border border-rose-400/50 px-2 py-0.5 font-mono font-bold text-rose-300">
                DATA UNAVAILABLE
              </span>
            ) : (
              <span className="rounded bg-[#35D9F2]/15 border border-[#35D9F2]/40 px-2 py-0.5 font-mono font-bold text-[#35D9F2]">
                LIVE PROVIDER DATA — MODEL-BASED ESTIMATE
              </span>
            )}
            <span className="text-theme-muted">
              {errorMessage
                ? errorMessage
                : isDemoMode
                  ? "Explicit Demo Mode active. Live Open-Meteo API calls are paused."
                  : "Open-Meteo Copernicus CAMS Global (~0.4° / ~45 km regional grid) — not physical roadside sensor telemetry."}
            </span>
          </div>
          <span className="font-mono text-[#B7A3F5] hidden lg:inline">
            Active Focus: {selectedLocation.display_name} ({selectedLocation.id})
          </span>
        </div>
      </div>

      {/* Main Active Workspace Viewport */}
      <main
        id="main-dashboard"
        className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 sm:py-8"
      >
        {activeWorkspace === "global" && (
          <GlobalIntelligenceWorkspace
            selectedLocation={selectedLocation}
            cities={orderedCities}
            onSelectLocation={handleSelectLocation}
            onRefreshAllCities={() => void fetchAllCitiesGrid()}
            isRefreshingAll={isRefreshingAllCities}
            isDemoMode={isDemoMode}
            liveAirQuality={liveAirQuality}
            viewMode={viewMode}
            onLaunchMission={handleLaunchMission}
            onNavigateWorkspace={(id) => navigateWorkspace(id as WorkspaceId)}
          />
        )}

        {activeWorkspace === "mission" && (
          <div id="workspace-mission" className="space-y-4">
            <AssistantPanel
              selectedLocation={selectedLocation}
              observationTime={isLiveOrCached ? liveAirQuality?.observation_time : null}
              usAqi={
                isLiveOrCached && liveAirQuality?.aqi.status === "available"
                  ? liveAirQuality.aqi.value
                  : null
              }
              aqiBand={
                isLiveOrCached && liveAirQuality?.aqi.status === "available"
                  ? liveAirQuality.aqi.band
                  : null
              }
              liveAirQuality={isLiveOrCached ? liveAirQuality : null}
              externalObjectiveRequest={externalObjectiveRequest}
              onReportGenerated={handleReportGenerated}
            />
          </div>
        )}

        {activeWorkspace === "signals" && (
          <EnvironmentalSignalsWorkspace
            selectedLocation={selectedLocation}
            liveAirQuality={liveAirQuality}
            viewMode={viewMode}
            onNavigateWorkspace={(id) => navigateWorkspace(id as WorkspaceId)}
          />
        )}

        {activeWorkspace === "predictive" && (
          <div id="workspace-predictive" className="space-y-4">
            <PredictiveIntelligenceSection
              selectedLocation={selectedLocation}
              isDashboardDemoMode={isDemoMode}
            />
          </div>
        )}

        {activeWorkspace === "historical" && (
          <div id="workspace-historical" className="space-y-4">
            <HistoricalTrendsSection
              selectedLocation={selectedLocation}
              isDashboardDemoMode={isDemoMode}
            />
          </div>
        )}

        {activeWorkspace === "cities" && (
          <CityIntelligenceWorkspace
            cities={orderedCities}
            selectedLocation={selectedLocation}
            onSelectLocation={handleSelectLocation}
            isDemoMode={isDemoMode}
            onLaunchMultiCityMission={() =>
              handleLaunchMission(
                "Compare the verified model air quality estimates across Lagos, Abuja, Nairobi, and Accra, including timestamps and any missing data."
              )
            }
          />
        )}

        {activeWorkspace === "reports" && (
          <IntelligenceReportsWorkspace
            sessionReports={sessionReports}
            onLaunchMission={handleLaunchMission}
          />
        )}
      </main>

      {/* Subtle Platform Footer */}
      <footer className="border-t border-theme-border/70 bg-[#120F22]/85 py-4 text-xs text-theme-muted">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            <strong className="text-[#F3F1FA]">ATMOSYN</strong> — Environmental Intelligence. Everywhere.
          </span>
          <span className="font-mono text-[11px] text-[#B7A3F5]">
            Firebase AI Logic (PREFER_ON_DEVICE) • Open-Meteo CAMS Global • MIT License
          </span>
        </div>
      </footer>
    </div>
  );
}
