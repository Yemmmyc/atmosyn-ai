"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  DEFAULT_CLOUD_GEMINI_MODEL,
  getFirebaseAIClient,
  getFirebaseReadinessSummary,
  type AppCheckInitStatus,
} from "@/lib/firebase";
import { runAutonomousEnvironmentalInvestigation } from "@/lib/environmentalAgent";
import {
  checkLocalGeminiNanoAvailability,
  HybridAssistantError,
  initializeLocalGeminiNanoModel,
  type LocalModelAvailability,
} from "@/lib/hybridAssistant";
import { isRequestCanceledError } from "@/lib/api";
import {
  AgentExecutedToolRecord,
  AgentInvestigationStep,
  AirQualityResponse,
  AqiBand,
  AssistantMode,
  AssistantResponse,
  LocationOption,
  PollutantCode,
} from "@/types/dashboard";

interface AssistantPanelProps {
  selectedLocation: LocationOption;
  observationTime?: string | null;
  usAqi?: number | null;
  aqiBand?: AqiBand | null;
  liveAirQuality?: AirQualityResponse | null;
  externalObjectiveRequest?: { id: number; objective: string } | null;
  onReportGenerated?: (entry: {
    id: string;
    question: string;
    locationDisplayName: string;
    response: AssistantResponse;
  }) => void;
}

interface ChatEntry {
  id: string;
  question: string;
  mode: AssistantMode;
  locationDisplayName: string;
  response: AssistantResponse;
}

const MODE_TABS: Array<{
  id: AssistantMode;
  label: string;
  shortDesc: string;
}> = [
    {
      id: "ask",
      label: "Ask ATMOSYN",
      shortDesc: "Autonomous multi-tool environmental investigation",
    },
    {
      id: "activity_planner",
      label: "Daily Activity Planner",
      shortDesc: "Exercise, walking, cycling, events & sensitive groups",
    },
    {
      id: "pollutant_education",
      label: "Pollutant Education",
      shortDesc: "Plain-language guide to PM2.5, PM10, NO2, O3 & SO2",
    },
    {
      id: "city_comparison",
      label: "City Comparison",
      shortDesc: "Compare Lagos, Abuja, Nairobi & Accra live estimates",
    },
  ];

const POLLUTANT_CODES: PollutantCode[] = ["PM2.5", "PM10", "NO2", "O3", "SO2"];

export default function AssistantPanel({
  selectedLocation,
  observationTime,
  usAqi,
  aqiBand,
  liveAirQuality,
  externalObjectiveRequest,
  onReportGenerated,
}: AssistantPanelProps) {
  const [statusLoading, setStatusLoading] = useState<boolean>(true);
  const [firebaseConfigured, setFirebaseConfigured] = useState<boolean>(false);
  const [appCheckStatus, setAppCheckStatus] =
    useState<AppCheckInitStatus>("not_configured");
  const [localModelStatus, setLocalModelStatus] =
    useState<LocalModelAvailability>("unsupported");
  const [cloudModelName, setCloudModelName] = useState<string>(
    DEFAULT_CLOUD_GEMINI_MODEL
  );
  const [statusMessage, setStatusMessage] = useState<string>(
    "Checking Firebase AI Logic Hybrid Inference configuration..."
  );
  const [isInitializingLocal, setIsInitializingLocal] =
    useState<boolean>(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [localInitNotice, setLocalInitNotice] = useState<string | null>(null);

  const [mode, setMode] = useState<AssistantMode>("ask");
  const [selectedPollutant, setSelectedPollutant] =
    useState<PollutantCode>("PM2.5");
  const [questionInput, setQuestionInput] = useState<string>("");
  const [chatEntries, setChatEntries] = useState<ChatEntry[]>([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [canceledNotice, setCanceledNotice] = useState<string | null>(null);
  const [liveSteps, setLiveSteps] = useState<AgentInvestigationStep[]>([]);
  const [liveTools, setLiveTools] = useState<AgentExecutedToolRecord[]>([]);
  const [errorBanner, setErrorBanner] = useState<{
    title: string;
    message: string;
    isUnavailable: boolean;
  } | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const lastHandledExternalIdRef = useRef<number | null>(null);

  const checkHybridStatus = useCallback(async () => {
    setStatusLoading(true);
    try {
      const readiness = getFirebaseReadinessSummary();
      const nanoStatus = await checkLocalGeminiNanoAvailability();
      setLocalModelStatus(nanoStatus);
      setCloudModelName(readiness.cloudModelName);

      if (readiness.configured) {
        try {
          const bundle = getFirebaseAIClient();
          setFirebaseConfigured(true);
          setAppCheckStatus(bundle.appCheckStatus);
          setStatusMessage(readiness.message);
        } catch (err) {
          setFirebaseConfigured(false);
          setAppCheckStatus("error");
          setStatusMessage(
            err instanceof Error
              ? err.message
              : "Failed to initialize Firebase AI Logic."
          );
        }
      } else {
        setFirebaseConfigured(false);
        setAppCheckStatus(readiness.appCheckStatus);
        setStatusMessage(readiness.message);
      }
    } finally {
      setStatusLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkHybridStatus();
    return () => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [checkHybridStatus]);

  const handleInitializeLocalModel = async () => {
    setIsInitializingLocal(true);
    setDownloadProgress(0);
    setLocalInitNotice(null);

    try {
      const status = await initializeLocalGeminiNanoModel((pct) => {
        setDownloadProgress(pct);
      });
      setLocalModelStatus(status);
      if (status === "available") {
        setLocalInitNotice(
          "On-device Gemini Nano initialized via model.initializeDeviceModel() and ready for local inference."
        );
      } else if (status === "unsupported" || status === "unavailable") {
        setLocalInitNotice(
          "On-device Gemini Nano is not available in this browser environment. ATMOSYN will automatically route PREFER_ON_DEVICE requests to Cloud Gemini."
        );
      } else {
        setLocalInitNotice(`Local model status: ${status}.`);
      }
    } catch (err) {
      setLocalInitNotice(
        err instanceof Error
          ? err.message
          : "Unable to initialize local Gemini Nano model."
      );
    } finally {
      setIsInitializingLocal(false);
    }
  };

  const suggestedPrompts: Array<{
    label: string;
    mode: AssistantMode;
    prompt: string;
  }> = React.useMemo(() => {
    const city = selectedLocation.city;
    return [
      {
        label: `Investigate ${city} conditions`,
        mode: "ask",
        prompt: `Investigate environmental conditions in ${city}, compare current air quality against the 7-day historical baseline, and identify upcoming risk or favorable windows.`,
      },
      {
        label: `Exercise safety in ${city}`,
        mode: "ask",
        prompt: `Is the air quality safe for outdoor exercise in ${city}?`,
      },
      {
        label: "Today's PM2.5 meaning",
        mode: "ask",
        prompt: `What does today's PM2.5 reading mean in ${selectedLocation.display_name}?`,
      },
      {
        label: "Elevated pollutants",
        mode: "ask",
        prompt: `Which pollutants are elevated in ${city} right now?`,
      },
      {
        label: "Children outdoors",
        mode: "ask",
        prompt: `What should I consider before taking my children outdoors in ${city}?`,
      },
      {
        label: "Daily activity plan",
        mode: "activity_planner",
        prompt: `Create a general daily activity plan for outdoor exercise, walking, cycling, outdoor events, and sensitive-group precautions in ${city} using available future forecast hours.`,
      },
      {
        label: "Family routine & low-emission plan",
        mode: "activity_planner",
        prompt: `Build a family daily routine plan for ${city} covering children's outdoor play, school commute timing, household errands, elderly precautions, and practical low-emission habits using only available future forecast hours.`,
      },
      {
        label: "Indoor air & ventilation tips",
        mode: "activity_planner",
        prompt: `Based on current and upcoming outdoor model conditions in ${city}, share practical indoor air-quality and ventilation timing tips (clearly distinguishing general household guidance from outdoor model data).`,
      },
      {
        label: `Explain ${selectedPollutant}`,
        mode: "pollutant_education",
        prompt: `Explain what ${selectedPollutant} is in accessible language and what the current model reading in ${city} indicates.`,
      },
      {
        label: "Compare all 4 cities",
        mode: "city_comparison",
        prompt:
          "Compare the verified model air quality estimates across Lagos, Abuja, Nairobi, and Accra, including timestamps and any missing data.",
      },
    ];
  }, [selectedLocation, selectedPollutant]);

  const submitQuestion = useCallback(
    async (
      rawQuestion: string,
      overrideMode?: AssistantMode,
      overridePollutant?: PollutantCode
    ) => {
      const trimmed = rawQuestion.trim();
      if (!trimmed) return;

      const targetMode = overrideMode ?? mode;
      const targetPollutant = overridePollutant ?? selectedPollutant;

      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setIsSubmitting(true);
      setErrorBanner(null);
      setCanceledNotice(null);
      setLiveSteps([]);
      setLiveTools([]);

      try {
        const res = await runAutonomousEnvironmentalInvestigation({
          selectedLocation,
          mode: targetMode,
          question: trimmed,
          pollutantCode:
            targetMode === "pollutant_education" ? targetPollutant : null,
          liveAirQuality,
          onStepProgress: (steps, tools) => {
            if (abortRef.current !== controller || controller.signal.aborted) {
              return;
            }
            setLiveSteps(steps);
            setLiveTools(tools);
          },
          onDownloadProgress: (pct) => setDownloadProgress(pct),
          signal: controller.signal,
        });

        if (abortRef.current !== controller || controller.signal.aborted) {
          return;
        }

        const newEntryId = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setChatEntries((prev) => [
          ...prev,
          {
            id: newEntryId,
            question: trimmed,
            mode: res.mode,
            locationDisplayName: selectedLocation.display_name,
            response: res,
          },
        ]);
        onReportGenerated?.({
          id: newEntryId,
          question: trimmed,
          locationDisplayName: selectedLocation.display_name,
          response: res,
        });
        setQuestionInput("");
        if (typeof window !== "undefined") {
          window.dispatchEvent(new Event("atmosyn-investigation-saved"));
        }
        void checkLocalGeminiNanoAvailability().then(setLocalModelStatus);
      } catch (err) {
        if (isRequestCanceledError(err) || controller.signal.aborted) {
          return;
        }
        if (err instanceof HybridAssistantError) {
          setErrorBanner({
            title: err.isUnavailable
              ? "ATMOSYN Hybrid Inference Unavailable"
              : err.code === "hybrid_inference_timeout"
                ? "Hybrid Inference Timed Out"
                : err.isNetworkError
                  ? "Hybrid Inference Network Failure"
                  : "Hybrid Inference Request Failed",
            message: err.message,
            isUnavailable: err.isUnavailable,
          });
        } else {
          setErrorBanner({
            title: "Hybrid Inference Request Failed",
            message:
              err instanceof Error
                ? err.message
                : "Unable to complete ATMOSYN hybrid inference request.",
            isUnavailable: false,
          });
        }
      } finally {
        if (abortRef.current === controller) {
          abortRef.current = null;
          setIsSubmitting(false);
        }
      }
    },
    [mode, selectedLocation, selectedPollutant, liveAirQuality, onReportGenerated]
  );

  useEffect(() => {
    if (
      externalObjectiveRequest &&
      externalObjectiveRequest.id !== lastHandledExternalIdRef.current &&
      externalObjectiveRequest.objective.trim().length > 1
    ) {
      lastHandledExternalIdRef.current = externalObjectiveRequest.id;
      setQuestionInput(externalObjectiveRequest.objective);
      void submitQuestion(externalObjectiveRequest.objective);
    }
  }, [externalObjectiveRequest, submitQuestion]);

  const handleCancelInvestigation = useCallback(() => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setIsSubmitting(false);
    setLiveSteps([]);
    setLiveTools([]);
    setCanceledNotice(
      "Autonomous investigation canceled. You can submit a new environmental objective whenever ready."
    );
  }, []);

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitQuestion(questionInput);
  };

  return (
    <section
      id="section-assistant"
      aria-labelledby="heading-ai-assistant"
      className="rounded-2xl bg-gradient-to-br from-[#211C39] via-[#1C1732] to-[#120F22] text-theme-text p-6 sm:p-8 border border-[#8057E8]/45 shadow-lg"
    >
      {/* Header & Hybrid Inference Status */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4 border-b border-theme-border pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 mb-2.5">
            {statusLoading ? (
              <span className="inline-flex items-center gap-2 rounded-full bg-theme-secondary border border-theme-border px-3 py-1 text-xs font-semibold text-theme-muted">
                Checking Firebase Hybrid AI Status...
              </span>
            ) : firebaseConfigured ? (
              <span
                data-testid="hybrid-status-pill"
                className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-400/45 px-3 py-1 text-xs font-semibold text-emerald-300"
              >
                <span
                  className="h-2 w-2 rounded-full bg-emerald-400"
                  aria-hidden="true"
                />
                Hybrid AI Ready (PREFER_ON_DEVICE • Cloud: {cloudModelName})
              </span>
            ) : (
              <span
                data-testid="hybrid-status-pill"
                className="inline-flex items-center gap-2 rounded-full bg-amber-500/15 border border-amber-400/45 px-3 py-1 text-xs font-semibold text-amber-300"
              >
                <span
                  className="h-2 w-2 rounded-full bg-amber-400"
                  aria-hidden="true"
                />
                Hybrid Inference Unavailable (Firebase AI Logic Config Required)
              </span>
            )}

            {/* Local Gemini Nano Capability Indicator */}
            <span
              data-testid="local-model-status-pill"
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${localModelStatus === "available"
                  ? "bg-emerald-500/15 border-emerald-400/45 text-emerald-300"
                  : localModelStatus === "downloadable" ||
                    localModelStatus === "downloading"
                    ? "bg-teal-500/15 border-theme-accent/45 text-theme-mint"
                    : "bg-theme-secondary border-theme-border text-theme-muted"
                }`}
            >
              Gemini Nano:{" "}
              {localModelStatus === "available"
                ? "Ready On-Device"
                : localModelStatus === "downloadable"
                  ? "Downloadable"
                  : localModelStatus === "downloading"
                    ? "Downloading..."
                    : "Unavailable (Cloud Fallback Active)"}
            </span>

            {/* App Check Status Indicator */}
            <span
              data-testid="app-check-status-pill"
              className="inline-flex items-center rounded-full bg-theme-secondary border border-theme-border px-3 py-1 text-xs font-semibold text-theme-mint"
            >
              App Check:{" "}
              {appCheckStatus === "initialized"
                ? "Attested (reCAPTCHA Enterprise)"
                : appCheckStatus === "debug_enabled"
                  ? "Dev Debug Token Active"
                  : appCheckStatus === "error"
                    ? "Initialization Error"
                    : "Unconfigured"}
            </span>

            <span className="inline-flex items-center rounded-full bg-theme-secondary border border-theme-border px-3 py-1 text-xs font-semibold text-theme-mint">
              Context: {selectedLocation.display_name} ({selectedLocation.id})
            </span>
          </div>

          <h2
            id="heading-ai-assistant"
            className="font-display text-2xl sm:text-3xl font-bold text-[#F3F1FA]"
          >
            AI Mission Control — Autonomous Environmental Agent
          </h2>
          <p className="mt-1.5 text-sm text-theme-muted max-w-3xl">
            Executes a 6-step autonomous environmental investigation (
            <code>UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN</code>
            ) across verified FastAPI Open-Meteo CAMS Global, Predictive Risk,
            and 7-day SQLite historical tools. Synthesizes findings via{" "}
            <strong className="text-theme-mint">
              Firebase AI Logic Hybrid Inference (
              <code>InferenceMode.PREFER_ON_DEVICE</code>)
            </strong>{" "}
            using on-device <strong className="text-theme-text">Gemini Nano</strong>{" "}
            or <strong className="text-theme-text">Cloud Gemini</strong>.
          </p>
        </div>

        {/* Live Context & Local Model Initialization Control */}
        <div className="rounded-xl bg-[#171329]/90 border border-theme-border p-3.5 text-xs space-y-1.5 shrink-0 min-w-[250px]">
          <div className="font-bold uppercase tracking-wider text-theme-mint">
            Active Grounding Context
          </div>
          <div className="text-theme-text font-semibold">
            {selectedLocation.display_name}
          </div>
          <div className="text-theme-muted">
            Model AQI:{" "}
            <strong className="text-theme-text">
              {usAqi !== null && usAqi !== undefined
                ? `${usAqi}${aqiBand ? ` (${aqiBand})` : ""}`
                : "Unavailable / Pending"}
            </strong>
          </div>
          <div className="text-theme-muted">
            Observation:{" "}
            <strong className="text-theme-text">
              {observationTime ?? "Synced on request"}
            </strong>
          </div>

          <div className="pt-2 border-t border-theme-border/80 space-y-1.5">
            <button
              type="button"
              onClick={() => void handleInitializeLocalModel()}
              disabled={isInitializingLocal}
              className="w-full rounded-lg border border-theme-accent/55 bg-theme-secondary px-3 py-1.5 text-xs font-semibold text-theme-mint hover:bg-[#223B52] focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-mint disabled:opacity-50 transition-colors"
            >
              {isInitializingLocal
                ? `Initializing Gemini Nano${downloadProgress !== null ? ` (${downloadProgress}%)` : "..."
                }`
                : localModelStatus === "available"
                  ? "Verify Local Gemini Nano"
                  : "Initialize Local Gemini Nano"}
            </button>

            {downloadProgress !== null && isInitializingLocal && (
              <div
                role="progressbar"
                aria-label="Gemini Nano on-device model download progress"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={downloadProgress}
                className="w-full h-1.5 rounded-full bg-theme-card overflow-hidden"
              >
                <div
                  style={{ width: `${downloadProgress}%` }}
                  className="h-full bg-theme-accent transition-all"
                />
              </div>
            )}

            {localInitNotice && (
              <p
                data-testid="local-model-init-notice"
                className="text-[11px] text-theme-muted leading-snug"
              >
                {localInitNotice}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* Hybrid Inference Unavailable Explicit Banner */}
      {!statusLoading && !firebaseConfigured && (
        <div
          role="status"
          aria-live="polite"
          data-testid="hybrid-unavailable-banner"
          className="mt-5 rounded-xl border border-amber-400/45 bg-[#171329]/90 p-4 text-xs sm:text-sm text-theme-muted"
        >
          <p className="font-bold text-amber-300 mb-1">
            HYBRID INFERENCE UNAVAILABLE — Firebase AI Logic Configuration
            Required
          </p>
          <p>
            {statusMessage} ATMOSYN will not fabricate AI responses when
            Firebase AI Logic is unconfigured. All live Open-Meteo AQI cards,
            pollutant readings, historical trends, and deterministic predictive
            intelligence above remain fully operational.
          </p>
        </div>
      )}

      {/* Capability Mode Selector */}
      <div className="mt-6 space-y-4">
        <div
          role="tablist"
          aria-label="ATMOSYN Assistant Capability Modes"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
        >
          {MODE_TABS.map((tab) => {
            const isSelected = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setMode(tab.id)}
                className={`text-left rounded-xl p-3 border transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-mint ${isSelected
                    ? "bg-[#6D42D8]/25 border-[#8057E8] text-[#F3F1FA] shadow-sm"
                    : "bg-theme-card/85 border-theme-border text-theme-muted hover:bg-theme-secondary hover:text-theme-text"
                  }`}
              >
                <div className="text-xs sm:text-sm font-bold">{tab.label}</div>
                <div className="text-[11px] opacity-85 mt-0.5 leading-snug">
                  {tab.shortDesc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Pollutant focus pills when Pollutant Education mode is active */}
        {mode === "pollutant_education" && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-theme-card/70 border border-theme-border p-3">
            <span className="text-xs font-semibold text-theme-muted mr-1">
              Pollutant focus:
            </span>
            {POLLUTANT_CODES.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setSelectedPollutant(code)}
                aria-pressed={selectedPollutant === code}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-mint ${selectedPollutant === code
                    ? "bg-[#6D42D8] text-[#F3F1FA] border-[#B7A3F5]"
                    : "bg-theme-secondary text-theme-mint border-theme-border hover:border-theme-accent"
                  }`}
              >
                {code}
              </button>
            ))}
          </div>
        )}

        {/* Suggested Prompts / Agent Objectives */}
        <div className="space-y-2">
          <p className="text-xs font-bold uppercase tracking-wider text-theme-mint">
            Autonomous Investigation Objectives &amp; Suggested Prompts ({selectedLocation.city})
          </p>
          <div className="flex flex-wrap gap-2">
            {suggestedPrompts.map((item) => (
              <button
                key={item.label}
                type="button"
                disabled={isSubmitting}
                onClick={() => {
                  setMode(item.mode);
                  setQuestionInput(item.prompt);
                  void submitQuestion(item.prompt, item.mode);
                }}
                className="rounded-lg bg-theme-secondary border border-theme-border px-3 py-1.5 text-xs font-medium text-theme-text hover:border-theme-accent hover:text-theme-mint focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-mint disabled:opacity-50 transition-colors"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Question / Objective Input Form */}
        <form
          onSubmit={handleFormSubmit}
          className="flex flex-col sm:flex-row gap-3"
        >
          <label htmlFor="atmosyn-assistant-input" className="sr-only">
            Ask ATMOSYN about environmental air quality in{" "}
            {selectedLocation.display_name}
          </label>
          <input
            id="atmosyn-assistant-input"
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder={`Enter an environmental objective for ${selectedLocation.city} (e.g., Investigate air quality, risks, 7-day trends, or compare cities)...`}
            maxLength={800}
            disabled={isSubmitting}
            className="flex-1 rounded-xl border border-theme-border bg-[#171329]/90 px-4 py-3 text-sm text-theme-text placeholder:text-theme-muted/70 focus:border-theme-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-mint disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={isSubmitting || questionInput.trim().length < 2}
            className="rounded-xl bg-[#6D42D8] px-5 py-3 text-sm font-bold text-[#F3F1FA] hover:bg-[#9470F2] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9F2] disabled:opacity-50 transition-colors shrink-0"
          >
            {isSubmitting ? "Running Agent Investigation..." : "Generate Insights"}
          </button>
        </form>

        {/* Live 6-Step Investigation Progress State */}
        {isSubmitting && (
          <div
            role="status"
            aria-live="polite"
            data-testid="agent-live-progress"
            className="rounded-xl border border-theme-accent/45 bg-[#171329]/95 p-4 space-y-3 text-sm text-theme-text"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="h-4 w-4 rounded-full border-2 border-theme-mint border-t-transparent animate-spin shrink-0"
                />
                <span>
                  Autonomous Agent executing 6-step investigation for{" "}
                  <strong>{selectedLocation.display_name}</strong> via verified
                  FastAPI tools and Firebase AI Logic (<code>PREFER_ON_DEVICE</code>
                  )...
                </span>
              </div>
              <button
                type="button"
                data-testid="cancel-investigation-btn"
                onClick={handleCancelInvestigation}
                className="rounded-lg border border-rose-400/50 bg-rose-500/15 px-3 py-1.5 text-xs font-semibold text-rose-200 hover:bg-rose-500/25 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#35D9F2] transition-colors shrink-0"
              >
                Cancel Investigation
              </button>
            </div>

            {liveSteps.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
                {liveSteps.map((step) => (
                  <div
                    key={step.id}
                    className={`rounded-lg border p-2 text-[11px] ${step.status === "completed"
                        ? "bg-emerald-500/10 border-emerald-400/40 text-emerald-200"
                        : step.status === "running"
                          ? "bg-teal-500/15 border-theme-mint text-theme-mint"
                          : "bg-theme-card/60 border-theme-border text-theme-muted"
                      }`}
                  >
                    <div className="font-mono font-bold">{step.label}</div>
                    <div className="mt-0.5 text-[10px] opacity-85 truncate">
                      {step.status.toUpperCase()}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {liveTools.length > 0 && (
              <div className="text-xs font-mono text-theme-mint">
                Tools executed:{" "}
                {liveTools.map((t) => `${t.label} (${t.status})`).join(" • ")}
              </div>
            )}
          </div>
        )}

        {/* Canceled Investigation Notice */}
        {!isSubmitting && canceledNotice && (
          <div
            role="status"
            aria-live="polite"
            data-testid="investigation-canceled-notice"
            className="rounded-xl border border-theme-border bg-[#171329]/90 p-3.5 text-xs sm:text-sm text-theme-muted"
          >
            {canceledNotice}
          </div>
        )}

        {/* Error / Unavailable Alert */}
        {errorBanner && (
          <div
            role="alert"
            aria-live="assertive"
            className={`rounded-xl border p-4 text-xs sm:text-sm ${errorBanner.isUnavailable
                ? "border-amber-400/50 bg-[#171329]/95 text-amber-100"
                : "border-red-500/50 bg-[#171329]/95 text-red-100"
              }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="font-bold">{errorBanner.title}</p>
                <p className="text-theme-muted mt-1">{errorBanner.message}</p>
              </div>
              <button
                type="button"
                onClick={() => void checkHybridStatus()}
                className="self-start sm:self-auto rounded-lg border border-theme-border bg-theme-secondary px-3 py-1.5 text-xs font-semibold text-theme-mint hover:border-theme-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-theme-mint shrink-0"
              >
                Re-check Hybrid Status
              </button>
            </div>
          </div>
        )}

        {/* Investigation Output Feed */}
        <div
          aria-label="ATMOSYN hybrid intelligence output history"
          className="space-y-4 pt-2"
        >
          {chatEntries.length === 0 ? (
            <div className="rounded-xl bg-[#171329]/80 border border-theme-border p-5 text-xs sm:text-sm text-theme-muted space-y-3">
              <p className="font-semibold text-theme-text">
                Autonomous Environmental AI Agent ready for{" "}
                {selectedLocation.display_name}.
              </p>
              <p>
                When you submit an environmental question or objective, ATMOSYN
                executes a verifiable 6-step workflow:
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-[11px] font-mono">
                {[
                  "1. UNDERSTAND",
                  "2. PLAN",
                  "3. GATHER",
                  "4. ANALYSE",
                  "5. REPORT",
                  "6. EXPLAIN",
                ].map((stepLabel) => (
                  <div
                    key={stepLabel}
                    className="rounded-lg bg-theme-card border border-theme-border px-2.5 py-2 text-theme-mint font-bold"
                  >
                    {stepLabel}
                  </div>
                ))}
              </div>
              <p>
                Every report logs the exact FastAPI retrieval tools executed,
                compares current observations against the 7-day SQLite/CAMS
                historical baseline, exposes the Firebase{" "}
                <code>inferenceSource</code> (
                <strong className="text-emerald-300">ON_DEVICE</strong> or{" "}
                <strong className="text-theme-mint">IN_CLOUD</strong>), and
                delivers the 5-section structured response contract.
              </p>
            </div>
          ) : (
            [...chatEntries].reverse().map((entry) => {
              const { response } = entry;
              const sourceLabel = response.inference_source;
              const trace = response.investigation;

              return (
                <article
                  key={entry.id}
                  data-testid="agent-investigation-report"
                  className="rounded-xl bg-[#171329]/95 border border-theme-border p-5 space-y-4"
                >
                  {/* Turn Header & Actual Firebase inferenceSource Badge */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-theme-border pb-3">
                    <div>
                      <span className="text-[11px] font-bold uppercase tracking-wider text-theme-mint">
                        {entry.locationDisplayName} • Mode:{" "}
                        {entry.mode.replace("_", " ")}
                        {trace ? ` • ${trace.objectiveCategory}` : ""}
                      </span>
                      <h3 className="text-sm sm:text-base font-bold text-theme-text mt-0.5">
                        “{entry.question}”
                      </h3>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-[11px]">
                      {sourceLabel === "ON_DEVICE" && (
                        <span
                          data-testid="inference-source-badge"
                          className="inline-flex items-center gap-1.5 rounded bg-emerald-500/20 border border-emerald-400/50 px-2.5 py-0.5 font-extrabold text-emerald-300"
                        >
                          <span
                            className="h-2 w-2 rounded-full bg-emerald-400"
                            aria-hidden="true"
                          />
                          ON_DEVICE
                        </span>
                      )}
                      {sourceLabel === "IN_CLOUD" && (
                        <span
                          data-testid="inference-source-badge"
                          className="inline-flex items-center gap-1.5 rounded bg-teal-500/20 border border-theme-accent/55 px-2.5 py-0.5 font-extrabold text-theme-mint"
                        >
                          <span
                            className="h-2 w-2 rounded-full bg-theme-mint"
                            aria-hidden="true"
                          />
                          IN_CLOUD
                        </span>
                      )}
                      <span className="rounded bg-theme-secondary border border-theme-border px-2 py-0.5 font-semibold text-theme-text">
                        {response.model}
                      </span>
                      {typeof response.latency_ms === "number" && (
                        <span
                          data-testid="inference-latency-badge"
                          className="rounded bg-theme-secondary border border-theme-border px-2 py-0.5 font-mono font-medium text-theme-muted"
                        >
                          {response.latency_ms} ms
                        </span>
                      )}
                      <span className="text-theme-muted font-mono">
                        Generated: {response.generated_at}
                      </span>
                    </div>
                  </div>

                  {/* Autonomous Agent 6-Step Execution Trace & Tool Audit Ledger */}
                  {trace && (
                    <div
                      data-testid="agent-workflow-trace"
                      className="rounded-xl bg-[#171329] border border-theme-border p-4 space-y-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="rounded bg-[#12B8A6]/20 border border-theme-mint/50 px-2 py-0.5 text-[10px] font-mono font-bold uppercase text-theme-mint">
                            Autonomous Agent Workflow Trace
                          </span>
                          <span className="text-xs font-semibold text-theme-text">
                            {trace.executedTools.filter((t) => t.status === "succeeded").length}/
                            {trace.executedTools.length} Verification Tools Succeeded
                          </span>
                        </div>
                        <span className="text-[11px] font-mono text-theme-muted">
                          Total Pipeline: {trace.totalDurationMs} ms
                        </span>
                      </div>

                      {/* 6-Step Pipeline Badges */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2">
                        {trace.steps.map((st) => (
                          <div
                            key={st.id}
                            data-testid={`agent-step-${st.id}`}
                            className="rounded-lg bg-[#211C39] border border-theme-border p-2.5 space-y-1"
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-[10px] font-mono font-bold text-theme-mint">
                                {st.label}
                              </span>
                              <span className="h-1.5 w-1.5 rounded-full bg-[#8BCB88]" />
                            </div>
                            <p className="text-[11px] text-theme-muted leading-snug">
                              {st.summary}
                            </p>
                          </div>
                        ))}
                      </div>

                      {/* Deterministic Evidence Comparison & Executed Tools */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
                        <div
                          data-testid="agent-deterministic-findings"
                          className="lg:col-span-5 rounded-lg bg-[#211C39] border border-theme-border p-3 space-y-1.5 text-xs"
                        >
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#8BCB88]">
                            Deterministic Evidence Synthesis
                          </div>
                          <div className="text-theme-text">
                            <span className="text-theme-muted">7-Day Baseline Compare:</span>{" "}
                            <strong className="font-mono">
                              {trace.deterministicFindings.baselineComparisonLabel}
                            </strong>
                          </div>
                          <div className="text-theme-text">
                            <span className="text-theme-muted">24h Peak Forecast Risk:</span>{" "}
                            <strong className="font-mono text-theme-mint">
                              {trace.deterministicFindings.peakForecast24hRisk ?? "Unavailable"}
                              {trace.deterministicFindings.peakForecast24hAqi !== null
                                ? ` (AQI ${trace.deterministicFindings.peakForecast24hAqi})`
                                : ""}
                            </strong>
                          </div>
                          <div className="text-theme-text">
                            <span className="text-theme-muted">Optimal Forecast Window:</span>{" "}
                            <span className="font-mono text-[11px]">
                              {trace.deterministicFindings.favorableWindowSummary}
                            </span>
                          </div>
                        </div>

                        <div
                          data-testid="agent-executed-tools"
                          className="lg:col-span-7 rounded-lg bg-[#211C39] border border-theme-border p-3 space-y-1.5 text-xs"
                        >
                          <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-theme-mint">
                            Executed FastAPI Verification Tools ({trace.executedTools.length})
                          </div>
                          <div className="space-y-1">
                            {trace.executedTools.map((tool) => (
                              <div
                                key={tool.toolId}
                                className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 border-b border-theme-border/50 last:border-b-0 pb-1 last:pb-0"
                              >
                                <div className="font-mono text-[11px] text-theme-text">
                                  <span
                                    className={
                                      tool.status === "succeeded"
                                        ? "text-[#8BCB88] font-bold"
                                        : "text-amber-300 font-bold"
                                    }
                                  >
                                    [{tool.status === "succeeded" ? "OK" : "WARN"}]
                                  </span>{" "}
                                  {tool.endpoint}
                                </div>
                                <div className="text-[11px] text-theme-muted font-mono">
                                  {tool.evidenceSummary} ({tool.durationMs} ms)
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Unsupported Domain Boundary Alert (when user asks about weather/climate/water/soil) */}
                      {trace.unsupportedDomainsDetected.length > 0 && (
                        <div
                          data-testid="agent-unsupported-domain-notice"
                          className="rounded-lg bg-amber-950/40 border border-amber-400/45 p-3 text-xs text-amber-100 space-y-1"
                        >
                          <div className="font-bold text-amber-300 uppercase tracking-wider text-[11px]">
                            Unconnected Environmental Domain Boundary Disclosure
                          </div>
                          {trace.unsupportedDomainsDetected.map((d) => (
                            <p key={d.domainKey} className="text-xs leading-relaxed">
                              <strong>{d.domainLabel}:</strong> {d.reason}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Five-Section Response Contract Layout */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-[#211C39]/90 border border-[#35D9F2]/35 p-5 space-y-2">
                      <span className="inline-block rounded-md bg-[#35D9F2]/15 border border-[#35D9F2]/40 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#35D9F2]">
                        1. Verified Provider Data
                      </span>
                      <p className="text-sm text-[#F3F1FA] leading-relaxed">
                        {response.sections.verified_data_summary}
                      </p>
                      <p className="text-xs font-mono text-theme-muted pt-1">
                        Observation:{" "}
                        {response.verified_context.observation_time ??
                          "Unavailable"}{" "}
                        • Retrieved:{" "}
                        {response.verified_context.retrieval_time ??
                          "Unavailable"}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#211C39]/90 border border-[#8057E8]/40 p-5 space-y-2">
                      <span className="inline-block rounded-md bg-[#8057E8]/20 border border-[#B7A3F5]/45 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#B7A3F5]">
                        2. Forecast Data (Future Hours Only)
                      </span>
                      <p className="text-sm text-[#F3F1FA] leading-relaxed">
                        {response.sections.forecast_context}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl bg-[#241E40] border border-[#8057E8]/55 p-5 space-y-2">
                    <span className="inline-block rounded-md bg-[#8057E8]/25 border border-[#B7A3F5]/50 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#F3F1FA]">
                      3. AI Interpretation (Hybrid Gemini)
                    </span>
                    <p className="text-sm sm:text-[15px] text-[#F3F1FA] leading-relaxed whitespace-pre-line">
                      {response.sections.ai_interpretation}
                    </p>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    <div className="rounded-xl bg-[#211C39]/85 border border-[#FFB547]/40 p-5 space-y-2">
                      <span className="inline-block rounded-md bg-[#FFB547]/15 border border-[#FFB547]/45 px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#FFB547]">
                        4. General Health Guidance (Non-Medical)
                      </span>
                      <p className="text-sm text-[#F3F1FA] leading-relaxed">
                        {response.sections.general_health_guidance}
                      </p>
                    </div>

                    <div className="rounded-xl bg-[#211C39]/85 border border-theme-border p-5 space-y-2">
                      <span className="inline-block rounded-md bg-[#171329] border border-theme-border px-2.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-wider text-[#B7A3F5]">
                        5. Model Limitations Notice
                      </span>
                      <p className="text-sm text-theme-muted leading-relaxed">
                        {response.sections.model_limitations_notice}
                      </p>
                    </div>
                  </div>

                  {/* Verified 4-City Comparison Table when mode is city_comparison */}
                  {response.city_comparisons.length > 0 && (
                    <div className="rounded-xl bg-theme-card border border-theme-border p-4 overflow-x-auto">
                      <div className="text-xs font-bold uppercase tracking-wider text-theme-mint mb-2.5">
                        Verified 4-City Model Comparison Snapshot
                      </div>
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="border-b border-theme-border text-theme-muted uppercase">
                            <th scope="col" className="py-2 pr-3">
                              City
                            </th>
                            <th scope="col" className="py-2 px-3">
                              US AQI
                            </th>
                            <th scope="col" className="py-2 px-3">
                              Observation Time
                            </th>
                            <th scope="col" className="py-2 pl-3">
                              Missing Data Disclosure
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-theme-border/60">
                          {response.city_comparisons.map((citySnap) => (
                            <tr key={citySnap.location.id}>
                              <th
                                scope="row"
                                className="py-2 pr-3 font-semibold text-theme-text"
                              >
                                {citySnap.location.display_name}
                              </th>
                              <td className="py-2 px-3 font-bold text-theme-text">
                                {citySnap.us_aqi !== null
                                  ? `${citySnap.us_aqi} (${citySnap.aqi_band ?? ""})`
                                  : "DATA UNAVAILABLE"}
                              </td>
                              <td className="py-2 px-3 text-theme-muted">
                                {citySnap.observation_time
                                  ? `${citySnap.observation_time} (${citySnap.timezone})`
                                  : "Unavailable"}
                              </td>
                              <td className="py-2 pl-3 text-theme-muted">
                                {citySnap.missing_fields.length > 0
                                  ? `Missing: ${citySnap.missing_fields.join(", ")}`
                                  : "All 5 pollutants & AQI available"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {/* Footer Attribution */}
                  <div className="pt-2 border-t border-theme-border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-theme-muted">
                    <span>{response.attribution.provider_attribution}</span>
                    <span className="font-semibold text-theme-mint">
                      Firebase AI Logic • InferenceSource:{" "}
                      {sourceLabel ?? "VERIFIED"} • Autonomous 6-Step Grounded
                    </span>
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
