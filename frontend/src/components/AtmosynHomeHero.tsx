"use client";

import React, { useEffect, useState } from "react";
import AtmosynLogo from "@/components/AtmosynLogo";
import { loadRecentInvestigations } from "@/lib/environmentalAgent";
import { LocationOption, SavedInvestigationSummary } from "@/types/dashboard";

interface AtmosynHomeHeroProps {
  activeLocation: LocationOption;
  isLiveOrCached: boolean;
  isDemoMode: boolean;
  usAqi: number | null;
  aqiBand: string | null;
  observationTime: string | null;
  onJumpToWorkspace: (prefillObjective?: string) => void;
  onJumpToData: () => void;
  onJumpToDomains: () => void;
  onJumpToArchitecture: () => void;
}

/**
 * A. Home — Environmental Intelligence Overview (#section-home).
 *
 * Positions ATMOSYN as both a broad Environmental Intelligence Platform and an
 * Autonomous Environmental AI Agent. Features a prominent entry point to the
 * 6-step autonomous agent, verified telemetry summaries, recent investigations
 * from persistent storage, and Hybrid AI provenance without fabricated data.
 */
export default function AtmosynHomeHero({
  activeLocation,
  isLiveOrCached,
  isDemoMode,
  usAqi,
  aqiBand,
  observationTime,
  onJumpToWorkspace,
  onJumpToData,
  onJumpToDomains,
  onJumpToArchitecture,
}: AtmosynHomeHeroProps) {
  const [recentInvestigations, setRecentInvestigations] = useState<
    SavedInvestigationSummary[]
  >([]);

  useEffect(() => {
    setRecentInvestigations(loadRecentInvestigations());
    const handleStorageUpdate = () => {
      setRecentInvestigations(loadRecentInvestigations());
    };
    window.addEventListener("atmosyn-investigation-saved", handleStorageUpdate);
    return () => {
      window.removeEventListener(
        "atmosyn-investigation-saved",
        handleStorageUpdate
      );
    };
  }, []);

  const quickAgentMissions = [
    `Investigate environmental conditions and 7-day baseline shifts in ${activeLocation.city}`,
    `Analyse available environmental risks and optimal outdoor windows in ${activeLocation.city}`,
    "Compare environmental conditions and historical baselines across all 4 supported cities",
  ];

  return (
    <section
      id="section-home"
      aria-labelledby="heading-atmosyn-platform-home"
      className="rounded-2xl bg-[#152535] border border-[#284257] p-6 sm:p-8 shadow-sm space-y-6"
    >
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left column: Platform & Autonomous Agent Identity */}
        <div className="xl:col-span-7 space-y-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#12B8A6]/15 border border-[#56D6C5]/40 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#56D6C5]">
              <span
                className="h-2 w-2 rounded-full bg-[#8BCB88]"
                aria-hidden="true"
              />
              Adaptive Hybrid Environmental Intelligence
            </span>
            <span className="rounded-full bg-[#101D2A] border border-[#284257] px-3 py-1 text-xs font-mono text-[#8BCB88]">
              Autonomous Environmental AI Agent
            </span>
            <span className="rounded-full bg-[#1B2F42] border border-[#284257] px-3 py-1 text-xs font-mono text-[#A6BEC9]">
              InferenceMode.PREFER_ON_DEVICE
            </span>
          </div>

          <div className="flex items-start gap-4">
            <AtmosynLogo size={54} className="hidden sm:flex mt-1" />
            <div className="space-y-2">
              <h2
                id="heading-atmosyn-platform-home"
                className="text-xl sm:text-2xl font-bold tracking-tight text-[#EAF2F5]"
              >
                Environmental Intelligence. Everywhere.
              </h2>
              <p className="text-sm sm:text-base text-[#A6BEC9] leading-relaxed">
                ATMOSYN is a broad{" "}
                <strong className="text-[#EAF2F5]">
                  Environmental Intelligence Platform
                </strong>{" "}
                centered on an{" "}
                <strong className="text-[#56D6C5]">
                  Autonomous Environmental AI Agent
                </strong>
                . The agent understands environmental objectives, plans and
                executes bounded verification tools across{" "}
                <strong className="text-[#EAF2F5]">
                  Open-Meteo CAMS Global
                </strong>{" "}
                and SQLite historical series, and synthesizes evidence-grounded
                reports via{" "}
                <strong className="text-[#8BCB88]">
                  on-device Gemini Nano
                </strong>{" "}
                and{" "}
                <strong className="text-[#56D6C5]">
                  Firebase AI Logic Cloud Gemini
                </strong>
                .
              </p>
            </div>
          </div>

          {/* 3 Defining Capabilities */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <div className="rounded-xl bg-[#101D2A]/90 border border-[#284257] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#56D6C5]">
                1. 6-Step Agent Pipeline
              </div>
              <p className="mt-1 text-xs text-[#A6BEC9] leading-relaxed">
                Executes{" "}
                <code className="text-[#EAF2F5]">
                  UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN
                </code>{" "}
                with traceable FastAPI tool calls and evidence inspection.
              </p>
            </div>

            <div className="rounded-xl bg-[#101D2A]/90 border border-[#284257] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#8BCB88]">
                2. Multi-Domain Registry
              </div>
              <p className="mt-1 text-xs text-[#A6BEC9] leading-relaxed">
                Unifies operational Air Quality, Predictive Risk, Historical
                Trends, and Spatial Insights while clearly marking planned
                Weather &amp; Climate domains.
              </p>
            </div>

            <div className="rounded-xl bg-[#101D2A]/90 border border-[#284257] p-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#EAF2F5]">
                3. Hybrid AI Observatory
              </div>
              <p className="mt-1 text-xs text-[#A6BEC9] leading-relaxed">
                Truthfully reports{" "}
                <code className="text-[#8BCB88]">ON_DEVICE</code> vs{" "}
                <code className="text-[#56D6C5]">IN_CLOUD</code> execution,
                latency, CAMS Global ~45 km resolution, and missing data.
              </p>
            </div>
          </div>

          {/* Primary Entry Point CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onJumpToWorkspace()}
              className="rounded-xl bg-[#12B8A6] px-4 py-2.5 text-xs sm:text-sm font-bold text-[#101D2A] hover:bg-[#56D6C5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#56D6C5] transition-colors"
            >
              Launch Autonomous AI Agent
            </button>
            <button
              type="button"
              onClick={onJumpToDomains}
              className="rounded-xl bg-[#1B2F42] border border-[#284257] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#EAF2F5] hover:border-[#12B8A6] hover:text-[#56D6C5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#56D6C5] transition-colors"
            >
              Environmental Domain Modules (6)
            </button>
            <button
              type="button"
              onClick={onJumpToData}
              className="rounded-xl bg-[#101D2A] border border-[#284257] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[#56D6C5] hover:border-[#56D6C5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#56D6C5] transition-colors"
            >
              Inspect Live Telemetry
            </button>
            <button
              type="button"
              onClick={onJumpToArchitecture}
              className="rounded-xl bg-transparent border border-[#284257] px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#A6BEC9] hover:border-[#56D6C5] hover:text-[#EAF2F5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#56D6C5] transition-colors"
            >
              Hybrid AI Observatory
            </button>
          </div>
        </div>

        {/* Right column: Active Grounding Telemetry & Quick Agent Missions */}
        <div className="xl:col-span-5 rounded-xl bg-[#101D2A] border border-[#284257] p-5 space-y-4">
          <div className="flex items-center justify-between gap-2 border-b border-[#284257] pb-3">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#56D6C5]">
                Active Platform Grounding Context
              </span>
              <h3 className="text-base font-bold text-[#EAF2F5] mt-0.5">
                {activeLocation.display_name}
              </h3>
            </div>
            <span className="rounded-md bg-[#1B2F42] border border-[#284257] px-2.5 py-1 text-xs font-mono text-[#56D6C5]">
              {activeLocation.id}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-lg bg-[#152535] border border-[#284257] p-3">
              <span className="block text-[11px] uppercase tracking-wider text-[#A6BEC9]">
                Verified Model AQI
              </span>
              <span className="mt-1 block text-lg font-extrabold font-mono text-[#EAF2F5]">
                {isLiveOrCached && usAqi !== null
                  ? `${usAqi}${aqiBand ? ` (${aqiBand})` : ""}`
                  : isDemoMode
                    ? "Demo Mode Active"
                    : "Pending / Unavailable"}
              </span>
            </div>

            <div className="rounded-lg bg-[#152535] border border-[#284257] p-3">
              <span className="block text-[11px] uppercase tracking-wider text-[#A6BEC9]">
                Observation Timestamp
              </span>
              <span className="mt-1 block text-xs font-bold font-mono text-[#56D6C5]">
                {isLiveOrCached && observationTime
                  ? observationTime
                  : isDemoMode
                    ? "Simulated Baseline"
                    : "Awaiting Live Sync"}
              </span>
            </div>

            <div className="rounded-lg bg-[#152535] border border-[#284257] p-3">
              <span className="block text-[11px] uppercase tracking-wider text-[#A6BEC9]">
                Grid Coordinates
              </span>
              <span className="mt-1 block text-xs font-mono text-[#EAF2F5]">
                {activeLocation.latitude.toFixed(4)}°,{" "}
                {activeLocation.longitude.toFixed(4)}°
              </span>
            </div>

            <div className="rounded-lg bg-[#152535] border border-[#284257] p-3">
              <span className="block text-[11px] uppercase tracking-wider text-[#A6BEC9]">
                Operational Tools
              </span>
              <span className="mt-1 block text-xs font-mono text-[#8BCB88]">
                5 Verified FastAPI Tools
              </span>
            </div>
          </div>

          {/* Quick-Launch Agent Missions */}
          <div className="pt-2 border-t border-[#284257] space-y-2">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#56D6C5]">
              One-Click Autonomous Agent Objectives
            </span>
            <div className="space-y-1.5">
              {quickAgentMissions.map((mission) => (
                <button
                  key={mission}
                  type="button"
                  onClick={() => onJumpToWorkspace(mission)}
                  className="w-full text-left rounded-lg bg-[#152535] border border-[#284257] px-3 py-2 text-xs text-[#EAF2F5] hover:border-[#12B8A6] hover:text-[#56D6C5] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#56D6C5] transition-colors flex items-center justify-between gap-2"
                >
                  <span className="truncate">{mission}</span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-[11px] text-[#56D6C5] shrink-0"
                  >
                    Investigate →
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Recent Autonomous Investigations Feed (Persisted from real agent executions) */}
      {recentInvestigations.length > 0 && (
        <div
          data-testid="recent-investigations-panel"
          className="pt-4 border-t border-[#284257] space-y-3"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#56D6C5]">
              Recent Autonomous Agent Investigations ({recentInvestigations.length})
            </span>
            <span className="text-[11px] font-mono text-[#A6BEC9]">
              Persisted Local Investigation Log
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {recentInvestigations.slice(0, 3).map((item) => (
              <div
                key={item.investigationId}
                className="rounded-xl bg-[#101D2A] border border-[#284257] p-3.5 space-y-1.5 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-[#56D6C5] truncate">
                    {item.locationDisplayName}
                  </span>
                  <span className="rounded bg-[#152535] border border-[#284257] px-2 py-0.5 text-[10px] font-mono font-bold text-[#8BCB88] shrink-0">
                    {item.inferenceSource} • {item.toolsExecutedCount} tools
                  </span>
                </div>
                <p className="font-semibold text-[#EAF2F5] truncate">
                  “{item.objective}”
                </p>
                <p className="text-[11px] text-[#A6BEC9] line-clamp-2">
                  {item.headlineFinding}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
