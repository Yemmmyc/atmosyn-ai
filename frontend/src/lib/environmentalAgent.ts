"use client";

/**
 * ATMOSYN Autonomous Environmental AI Agent Coordinator.
 *
 * Implements a bounded, transparent 6-step autonomous investigation workflow:
 *   STEP 1 — UNDERSTAND: Parse the user's environmental objective, target location(s),
 *                        pollutant focus, and detect any unsupported domains.
 *   STEP 2 — PLAN:       Determine the required verified FastAPI tools and analysis steps.
 *   STEP 3 — GATHER:     Execute bounded retrieval tools against verified FastAPI endpoints
 *                        and record real execution status, HTTP codes, and latencies.
 *   STEP 4 — ANALYSE:    Normalize retrieved evidence, compare current AQI against the
 *                        7-day historical baseline, and extract deterministic risk windows.
 *   STEP 5 — REPORT:     Synthesize the 5-section grounded report via Firebase AI Logic
 *                        Hybrid Inference (`InferenceMode.PREFER_ON_DEVICE`).
 *   STEP 6 — EXPLAIN:    Attach source provenance, reasoning summary, missing-data ledger,
 *                        and model/domain limitations.
 *
 * Integrity invariants:
 * - Never claims a tool executed unless the underlying FastAPI request actually ran.
 * - Never fabricates readings for unsupported domains (weather, climate, water, soil, noise).
 * - Preserves full compatibility with the 5-section structured response contract and
 *   truthful `ON_DEVICE` vs `IN_CLOUD` inferenceSource reporting.
 */

import {
  fetchHistoricalAirQuality,
  fetchHistoricalCityComparison,
  fetchLiveAirQuality,
  fetchPredictiveIntelligence,
} from "@/lib/api";
import { FALLBACK_LOCATIONS } from "@/lib/demoFallback";
import {
  buildVerifiedCitySnapshot,
  generateHybridEnvironmentalInsights,
} from "@/lib/hybridAssistant";
import {
  AgentDeterministicFindings,
  AgentExecutedToolRecord,
  AgentInvestigationStep,
  AgentInvestigationTrace,
  AgentToolId,
  AirQualityResponse,
  AssistantMode,
  AssistantResponse,
  HistoricalAirQualityResponse,
  HistoricalCityComparisonResponse,
  LocationOption,
  PollutantCode,
  PredictiveIntelligenceResponse,
  SavedInvestigationSummary,
  UnsupportedDomainNotice,
  VerifiedCitySnapshot,
} from "@/types/dashboard";

const RECENT_INVESTIGATIONS_STORAGE_KEY = "atmosyn_recent_investigations_v1";
const SAVED_DOSSIERS_STORAGE_KEY = "atmosyn_saved_dossiers_v1";
const MAX_SAVED_INVESTIGATIONS = 6;

const UNSUPPORTED_DOMAIN_PATTERNS: Array<{
  domainKey: string;
  domainLabel: string;
  regex: RegExp;
  reason: string;
}> = [
  {
    domainKey: "weather_meteorology",
    domainLabel: "Weather & Meteorological Telemetry",
    regex: /\b(temperature|rainfall|precipitation|humidity|wind\s*speed|barometric|storm|uv\s*index)\b/i,
    reason:
      "Live meteorological variables (temperature, wind, humidity, rainfall) are not connected in the current ATMOSYN backend; analysis is grounded strictly in CAMS Global atmospheric composition data.",
  },
  {
    domainKey: "climate_intelligence",
    domainLabel: "Long-Term Climate Intelligence",
    regex: /\b(climate\s*change|global\s*warming|decadal|carbon\s*emission\s*inventory|co2\s*ppm|sea\s*level)\b/i,
    reason:
      "Multi-year climate normal and greenhouse-gas inventory datasets are planned modules and not currently connected; ATMOSYN evaluates up to 30-day historical and 24-hour forecast CAMS Global air-quality series.",
  },
  {
    domainKey: "water_soil_noise",
    domainLabel: "Hydrology, Soil & Acoustic Monitoring",
    regex: /\b(water\s*quality|groundwater|soil\s*contamination|noise\s*pollution|decibel|river\s*pollution)\b/i,
    reason:
      "Hydrological, soil, and acoustic sensor feeds are not integrated; ATMOSYN reports only verified atmospheric pollutant estimates (US AQI, PM2.5, PM10, NO2, O3, SO2).",
  },
  {
    domainKey: "indoor_sensor_telemetry",
    domainLabel: "Indoor Personal Sensor Telemetry",
    regex: /\b(indoor\s*sensor|inside\s*my\s*house|living\s*room\s*aqi|bedroom\s*air)\b/i,
    reason:
      "ATMOSYN does not read private indoor air monitors; indoor ventilation guidance is derived from outdoor CAMS Global regional model conditions (~0.4° / ~45 km grid).",
  },
];

export function detectUnsupportedDomains(
  question: string
): UnsupportedDomainNotice[] {
  const notices: UnsupportedDomainNotice[] = [];
  for (const item of UNSUPPORTED_DOMAIN_PATTERNS) {
    if (item.regex.test(question)) {
      notices.push({
        domainKey: item.domainKey,
        domainLabel: item.domainLabel,
        reason: item.reason,
      });
    }
  }
  return notices;
}

export function classifyObjective(
  question: string,
  explicitMode: AssistantMode
): {
  categoryLabel: string;
  resolvedMode: AssistantMode;
  requiresMultiCity: boolean;
  requiresHistoricalBaseline: boolean;
  requiresPredictiveRisk: boolean;
} {
  const lower = question.toLowerCase();

  const mentionsMultipleCities =
    explicitMode === "city_comparison" ||
    /\b(compare\s+(?:all\s+|the\s+|4\s+|four\s+|supported\s+|configured\s+|environmental\s+conditions\s+across\s+)?cities|all\s*4\s*cities|four\s*cities|across\s*(?:all\s+|4\s+|four\s+|supported\s+|configured\s+)?cities|regional\s*comparison|multi[-\s]*city)\b/i.test(
      lower
    ) ||
    ["lagos", "abuja", "nairobi", "accra"].filter((c) => lower.includes(c))
      .length >= 2;

  if (mentionsMultipleCities) {
    return {
      categoryLabel: "Multi-City Regional Environmental Investigation",
      resolvedMode: "city_comparison",
      requiresMultiCity: true,
      requiresHistoricalBaseline: true,
      requiresPredictiveRisk: true,
    };
  }

  if (
    explicitMode === "activity_planner" ||
    /\b(plan|schedule|routine|exercise|jog|run|walk|cycling|commute|children|errands|ventilation|window)\b/i.test(
      lower
    )
  ) {
    return {
      categoryLabel: "Decision-Support & Activity Window Investigation",
      resolvedMode: explicitMode,
      requiresMultiCity: false,
      requiresHistoricalBaseline: true,
      requiresPredictiveRisk: true,
    };
  }

  if (
    explicitMode === "pollutant_education" ||
    /\b(pm2\.?5|pm10|no2|o3|so2|ozone|nitrogen|sulphur|sulfur|particulate|pollutant)\b/i.test(
      lower
    )
  ) {
    return {
      categoryLabel: "Pollutant Exposure & Source Attribution Analysis",
      resolvedMode: explicitMode,
      requiresMultiCity: false,
      requiresHistoricalBaseline: true,
      requiresPredictiveRisk: true,
    };
  }

  return {
    categoryLabel: "Comprehensive Urban Environmental Investigation",
    resolvedMode: explicitMode,
    requiresMultiCity: false,
    requiresHistoricalBaseline: true,
    requiresPredictiveRisk: true,
  };
}

function buildInitialSteps(): AgentInvestigationStep[] {
  return [
    {
      id: "understand",
      stepNumber: 1,
      label: "STEP 1 — UNDERSTAND",
      status: "pending",
      summary: "Interpret environmental objective, target location, and domain scope.",
    },
    {
      id: "plan",
      stepNumber: 2,
      label: "STEP 2 — PLAN",
      status: "pending",
      summary: "Select bounded FastAPI environmental retrieval tools.",
    },
    {
      id: "gather",
      stepNumber: 3,
      label: "STEP 3 — GATHER",
      status: "pending",
      summary: "Retrieve verified CAMS Global, predictive risk, and historical data.",
    },
    {
      id: "analyse",
      stepNumber: 4,
      label: "STEP 4 — ANALYSE",
      status: "pending",
      summary: "Compare live observations against 7-day baseline and forecast risk windows.",
    },
    {
      id: "report",
      stepNumber: 5,
      label: "STEP 5 — REPORT",
      status: "pending",
      summary: "Synthesize 5-section grounded report via Firebase AI Logic.",
    },
    {
      id: "explain",
      stepNumber: 6,
      label: "STEP 6 — EXPLAIN",
      status: "pending",
      summary: "Document tool provenance, data freshness, and model uncertainty.",
    },
  ];
}

export interface RunAgentInvestigationParams {
  selectedLocation: LocationOption;
  mode: AssistantMode;
  question: string;
  pollutantCode?: PollutantCode | null;
  liveAirQuality?: AirQualityResponse | null;
  onStepProgress?: (
    steps: AgentInvestigationStep[],
    executedTools: AgentExecutedToolRecord[]
  ) => void;
  onDownloadProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

/**
 * Execute a full 6-step autonomous environmental investigation.
 */
export async function runAutonomousEnvironmentalInvestigation(
  params: RunAgentInvestigationParams
): Promise<AssistantResponse> {
  const {
    selectedLocation,
    mode,
    question,
    pollutantCode,
    liveAirQuality,
    onStepProgress,
    onDownloadProgress,
    signal,
  } = params;

  const investigationStartedAt = performance.now();
  const investigationId = `inv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const steps = buildInitialSteps();
  const executedTools: AgentExecutedToolRecord[] = [];

  const emitProgress = () => {
    onStepProgress?.(
      steps.map((s) => ({ ...s })),
      executedTools.map((t) => ({ ...t }))
    );
  };

  // ==========================================================================
  // STEP 1 — UNDERSTAND
  // ==========================================================================
  steps[0].status = "running";
  emitProgress();

  const classification = classifyObjective(question, mode);
  const unsupportedDomains = detectUnsupportedDomains(question);
  const scopeLabel = classification.requiresMultiCity
    ? "4-City Regional Scope (Lagos, Abuja, Nairobi, Accra)"
    : `${selectedLocation.display_name} (${selectedLocation.id})`;

  steps[0].status = "completed";
  steps[0].summary = `${classification.categoryLabel} • Scope: ${scopeLabel}`;
  steps[0].detail =
    unsupportedDomains.length > 0
      ? `Detected ${unsupportedDomains.length} unconnected domain request(s) (${unsupportedDomains.map((d) => d.domainLabel).join(", ")}); restricting factual analysis to verified CAMS Global air quality.`
      : "Objective maps to operational CAMS Global Air Quality, Predictive Risk, and Historical Trend domains.";
  emitProgress();

  // ==========================================================================
  // STEP 2 — PLAN
  // ==========================================================================
  steps[1].status = "running";
  emitProgress();

  const plannedToolNames: string[] = [
    "Live CAMS Global Air Quality (/api/v1/air-quality)",
    "Predictive Risk & Window Intelligence (/api/v1/air-quality/intelligence)",
    "7-Day Historical Baseline (/api/v1/air-quality/history)",
  ];
  if (classification.requiresMultiCity) {
    plannedToolNames.push(
      "4-City Live Snapshot Comparison (/api/v1/air-quality x4)",
      "4-City Historical Trend Comparison (/api/v1/air-quality/history/compare)"
    );
  }

  steps[1].status = "completed";
  steps[1].summary = `Planned ${plannedToolNames.length} bounded verification tools.`;
  steps[1].detail = plannedToolNames.join(" • ");
  emitProgress();

  // ==========================================================================
  // STEP 3 — GATHER
  // ==========================================================================
  steps[2].status = "running";
  emitProgress();

  let primaryAq: AirQualityResponse | null =
    liveAirQuality && liveAirQuality.location.id === selectedLocation.id
      ? liveAirQuality
      : null;
  let predictiveIntel: PredictiveIntelligenceResponse | null = null;
  let historicalBaseline: HistoricalAirQualityResponse | null = null;
  let historicalCityComp: HistoricalCityComparisonResponse | null = null;
  const cityComparisons: VerifiedCitySnapshot[] = [];

  // Tool 1: Live Air Quality
  let primaryAqErrorMessage: string | null = null;
  const t1Start = performance.now();
  if (primaryAq) {
    const staleTag = primaryAq.provenance.stale_fallback
      ? " • STALE CACHED FALLBACK"
      : primaryAq.provenance.cache_hit
      ? " • CACHE HIT"
      : "";
    executedTools.push({
      toolId: "live_air_quality_tool",
      label: "Live CAMS Global Air Quality",
      endpoint: `GET /api/v1/air-quality?location_id=${selectedLocation.id}`,
      status: "succeeded",
      httpStatus: 200,
      durationMs: Math.max(1, Math.round(performance.now() - t1Start)),
      evidenceSummary: `US AQI ${primaryAq.aqi.value ?? "N/A"} (${primaryAq.aqi.band ?? "Unavailable"}) • PM2.5 ${primaryAq.pm2_5.value ?? "N/A"} µg/m³ • ${primaryAq.hourly_forecast.points.length} future forecast hrs${staleTag}`,
    });
  } else {
    try {
      primaryAq = await fetchLiveAirQuality(selectedLocation.id, signal);
      const staleTag = primaryAq.provenance.stale_fallback
        ? " • STALE CACHED FALLBACK"
        : primaryAq.provenance.cache_hit
        ? " • CACHE HIT"
        : "";
      executedTools.push({
        toolId: "live_air_quality_tool",
        label: "Live CAMS Global Air Quality",
        endpoint: `GET /api/v1/air-quality?location_id=${selectedLocation.id}`,
        status: "succeeded",
        httpStatus: 200,
        durationMs: Math.max(1, Math.round(performance.now() - t1Start)),
        evidenceSummary: `US AQI ${primaryAq.aqi.value ?? "N/A"} (${primaryAq.aqi.band ?? "Unavailable"}) • PM2.5 ${primaryAq.pm2_5.value ?? "N/A"} µg/m³ • ${primaryAq.hourly_forecast.points.length} future forecast hrs${staleTag}`,
      });
    } catch (err) {
      primaryAqErrorMessage =
        err instanceof Error ? err.message : "Live air quality retrieval failed.";
      executedTools.push({
        toolId: "live_air_quality_tool",
        label: "Live CAMS Global Air Quality",
        endpoint: `GET /api/v1/air-quality?location_id=${selectedLocation.id}`,
        status: "failed",
        httpStatus: null,
        durationMs: Math.max(1, Math.round(performance.now() - t1Start)),
        evidenceSummary: primaryAqErrorMessage,
      });
    }
  }
  emitProgress();

  // Tool 2: Predictive Risk Intelligence (scheduled sequentially so it reuses Tool 1's live cache entry)
  const t2Start = performance.now();
  try {
    predictiveIntel = await fetchPredictiveIntelligence(
      selectedLocation.id,
      signal
    );
    executedTools.push({
      toolId: "predictive_risk_intelligence_tool",
      label: "Deterministic Predictive Risk & Windows",
      endpoint: `GET /api/v1/air-quality/intelligence?location_id=${selectedLocation.id}`,
      status: "succeeded",
      httpStatus: 200,
      durationMs: Math.max(1, Math.round(performance.now() - t2Start)),
      evidenceSummary: `Peak 24h Risk: ${predictiveIntel.daily_summary.peak_forecast_risk} (AQI ${predictiveIntel.daily_summary.peak_aqi ?? "N/A"}) • Risk Windows: ${predictiveIntel.risk_windows.length} • Favorable Windows: ${predictiveIntel.better_windows.windows.length}`,
    });
  } catch {
    executedTools.push({
      toolId: "predictive_risk_intelligence_tool",
      label: "Deterministic Predictive Risk & Windows",
      endpoint: `GET /api/v1/air-quality/intelligence?location_id=${selectedLocation.id}`,
      status: "failed",
      httpStatus: null,
      durationMs: Math.max(1, Math.round(performance.now() - t2Start)),
      evidenceSummary: "Predictive risk intelligence endpoint unavailable.",
    });
  }
  emitProgress();

  // Tool 3: 7-Day Historical Baseline (scheduled sequentially so historical compare in Tool 5 can reuse its warm cache/SQLite entry)
  const t3Start = performance.now();
  try {
    historicalBaseline = await fetchHistoricalAirQuality(
      selectedLocation.id,
      7,
      { signal }
    );
    executedTools.push({
      toolId: "historical_baseline_tool",
      label: "7-Day Historical CAMS Baseline (SQLite/Open-Meteo)",
      endpoint: `GET /api/v1/air-quality/history?location_id=${selectedLocation.id}&days=7`,
      status: "succeeded",
      httpStatus: 200,
      durationMs: Math.max(1, Math.round(performance.now() - t3Start)),
      evidenceSummary: `7d Avg AQI: ${historicalBaseline.period_summary.avg_us_aqi ?? "N/A"} • 7d Peak AQI: ${historicalBaseline.period_summary.max_us_aqi ?? "N/A"} • Completeness: ${historicalBaseline.data_completeness_percent}%`,
    });
  } catch {
    executedTools.push({
      toolId: "historical_baseline_tool",
      label: "7-Day Historical CAMS Baseline (SQLite/Open-Meteo)",
      endpoint: `GET /api/v1/air-quality/history?location_id=${selectedLocation.id}&days=7`,
      status: "failed",
      httpStatus: null,
      durationMs: Math.max(1, Math.round(performance.now() - t3Start)),
      evidenceSummary: "Historical baseline endpoint unavailable.",
    });
  }
  emitProgress();

  // Optional Tool 4 & Tool 5 when multi-city comparison is required
  if (classification.requiresMultiCity) {
    const primarySnap = buildVerifiedCitySnapshot(
      selectedLocation,
      primaryAq,
      primaryAqErrorMessage
    );
    const t4Start = performance.now();
    const citySnaps: VerifiedCitySnapshot[] = [];

    // Execute non-selected cities sequentially rather than a 4-way Promise.all burst.
    // The first non-selected city call warms the backend multi-coordinate batch cache,
    // allowing subsequent cities to hit the backend cache with zero extra upstream calls,
    // and reuses Tool 1's outcome (success or failure) for the selected city without re-fetching.
    for (const loc of FALLBACK_LOCATIONS) {
      if (loc.id === selectedLocation.id) {
        citySnaps.push(primarySnap);
        continue;
      }
      try {
        const aq = await fetchLiveAirQuality(loc.id, signal);
        citySnaps.push(buildVerifiedCitySnapshot(loc, aq));
      } catch (err) {
        citySnaps.push(
          buildVerifiedCitySnapshot(
            loc,
            null,
            err instanceof Error ? err.message : "City model data unavailable."
          )
        );
      }
    }

    cityComparisons.push(...citySnaps);
    const availableCount = citySnaps.filter(
      (c) => c.data_status === "available"
    ).length;

    executedTools.push({
      toolId: "multi_city_live_comparison_tool",
      label: "4-City Live Atmospheric Snapshot Matrix",
      endpoint: "GET /api/v1/air-quality (lagos-ng, abuja-ng, nairobi-ke, accra-gh)",
      status: availableCount > 0 ? "succeeded" : "failed",
      httpStatus: availableCount > 0 ? 200 : null,
      durationMs: Math.max(1, Math.round(performance.now() - t4Start)),
      evidenceSummary: `Retrieved live CAMS Global snapshots for ${availableCount}/4 canonical cities.`,
    });
    emitProgress();

    const t5Start = performance.now();
    try {
      historicalCityComp = await fetchHistoricalCityComparison(7, { signal });
      executedTools.push({
        toolId: "multi_city_historical_comparison_tool",
        label: "4-City 7-Day Historical Trend Comparison",
        endpoint: "GET /api/v1/air-quality/history/compare?days=7",
        status: "succeeded",
        httpStatus: 200,
        durationMs: Math.max(1, Math.round(performance.now() - t5Start)),
        evidenceSummary: `Compared 7-day historical baselines across ${historicalCityComp.cities_available}/4 cities.`,
      });
    } catch {
      executedTools.push({
        toolId: "multi_city_historical_comparison_tool",
        label: "4-City 7-Day Historical Trend Comparison",
        endpoint: "GET /api/v1/air-quality/history/compare?days=7",
        status: "failed",
        httpStatus: null,
        durationMs: Math.max(1, Math.round(performance.now() - t5Start)),
        evidenceSummary: "Multi-city historical comparison unavailable.",
      });
    }
  }

  const succeededToolsCount = executedTools.filter(
    (t) => t.status === "succeeded"
  ).length;
  steps[2].status = "completed";
  steps[2].summary = `Executed ${executedTools.length} verification tools (${succeededToolsCount} succeeded).`;
  steps[2].detail = executedTools
    .map((t) => `${t.label}: ${t.status.toUpperCase()} (${t.durationMs} ms)`)
    .join(" • ");
  emitProgress();

  // ==========================================================================
  // STEP 4 — ANALYSE
  // ==========================================================================
  steps[3].status = "running";
  emitProgress();

  const currentUsAqi =
    primaryAq?.aqi.status === "available" ? primaryAq.aqi.value : null;
  const currentAqiBand =
    primaryAq?.aqi.status === "available" ? primaryAq.aqi.band : null;
  const hist7dAvg = historicalBaseline?.period_summary?.avg_us_aqi ?? null;
  const hist7dPeak = historicalBaseline?.period_summary?.max_us_aqi ?? null;

  let deltaVs7dAvg: number | null = null;
  let baselineComparisonLabel = "7-day historical baseline comparison unavailable";
  if (currentUsAqi !== null && hist7dAvg !== null) {
    deltaVs7dAvg = Number((currentUsAqi - hist7dAvg).toFixed(1));
    if (Math.abs(deltaVs7dAvg) <= 3) {
      baselineComparisonLabel = `Near 7-day average (${deltaVs7dAvg >= 0 ? "+" : ""}${deltaVs7dAvg} AQI vs 7d mean ${hist7dAvg})`;
    } else if (deltaVs7dAvg > 3) {
      baselineComparisonLabel = `Elevated above 7-day average (+${deltaVs7dAvg} AQI vs 7d mean ${hist7dAvg})`;
    } else {
      baselineComparisonLabel = `Lower than 7-day average (${deltaVs7dAvg} AQI vs 7d mean ${hist7dAvg})`;
    }
  }

  const firstBetterWindow = predictiveIntel?.better_windows?.windows?.[0] ?? null;
  const favorableWindowSummary = firstBetterWindow
    ? `${firstBetterWindow.start_time.split("T")[1] ?? firstBetterWindow.start_time} – ${firstBetterWindow.end_time.split("T")[1] ?? firstBetterWindow.end_time} (Mean US AQI ${firstBetterWindow.mean_aqi}, ${firstBetterWindow.category})`
    : predictiveIntel?.better_windows?.note ??
      "No comparatively favorable window identified in current forecast horizon.";

  const primarySnapshot = buildVerifiedCitySnapshot(
    selectedLocation,
    primaryAq,
    primaryAqErrorMessage
  );

  const deterministicFindings: AgentDeterministicFindings = {
    currentUsAqi,
    currentAqiBand,
    observationTime: primaryAq?.observation_time ?? null,
    historical7dAvgAqi: hist7dAvg,
    historical7dPeakAqi: hist7dPeak,
    historical7dCompletenessPercent:
      historicalBaseline?.data_completeness_percent ?? null,
    historicalStorageOrigin:
      historicalBaseline?.origin?.storage_origin ?? null,
    deltaVs7dAvg,
    baselineComparisonLabel,
    peakForecast24hAqi: predictiveIntel?.daily_summary?.peak_aqi ?? null,
    peakForecast24hRisk:
      predictiveIntel?.daily_summary?.peak_forecast_risk ?? null,
    peakForecast24hTime: predictiveIntel?.daily_summary?.peak_time ?? null,
    elevatedRiskWindowsCount: predictiveIntel?.risk_windows?.length ?? 0,
    favorableWindowSummary,
    forecastDataQualityTier: predictiveIntel?.data_quality?.tier ?? null,
    forecastCompletenessPercent:
      predictiveIntel?.data_quality?.completeness_percent ?? null,
    missingVariables: primarySnapshot.missing_fields,
  };

  steps[3].status = "completed";
  steps[3].summary = `${baselineComparisonLabel} • 24h Peak Risk: ${deterministicFindings.peakForecast24hRisk ?? "Unavailable"}`;
  steps[3].detail = `Favorable window: ${favorableWindowSummary}`;
  emitProgress();

  // ==========================================================================
  // STEP 5 — REPORT
  // ==========================================================================
  if (signal?.aborted) {
    const abortErr =
      typeof DOMException !== "undefined"
        ? new DOMException("Investigation canceled by user.", "AbortError")
        : Object.assign(new Error("Investigation canceled by user."), {
            name: "AbortError",
          });
    throw abortErr;
  }

  steps[4].status = "running";
  emitProgress();

  let assistantResponse: AssistantResponse;
  try {
    assistantResponse = await generateHybridEnvironmentalInsights({
      selectedLocation,
      mode: classification.resolvedMode,
      question,
      pollutantCode,
      liveAirQuality: primaryAq,
      predictiveIntelligence: predictiveIntel,
      historicalBaseline,
      historicalCityComparison: historicalCityComp,
      preloadedCityComparisons:
        cityComparisons.length > 0 ? cityComparisons : undefined,
      unsupportedDomains,
      onDownloadProgress,
      signal,
    });
  } catch (err) {
    steps[4].status = "failed";
    steps[4].summary =
      err instanceof Error
        ? err.message
        : "Failed to synthesize hybrid AI report.";
    emitProgress();
    throw err;
  }

  steps[4].status = "completed";
  steps[4].summary = `Synthesized 5-section grounded report via ${assistantResponse.inference_source ?? "IN_CLOUD"} in ${assistantResponse.latency_ms ?? 0} ms.`;
  emitProgress();

  // ==========================================================================
  // STEP 6 — EXPLAIN
  // ==========================================================================
  steps[5].status = "running";
  emitProgress();

  const uncertaintyAndLimitations: string[] = [
    "Spatial Resolution Boundary: Open-Meteo CAMS Global outputs represent ~0.4° (~45 km) regional grid cells and cannot measure localized street-canyon traffic, diesel generator plumes, or indoor exposure.",
    "Temporal Resolution Boundary: Underlying CAMS Global atmospheric composition fields have 3-hourly native resolution interpolated to 1-hourly API timestamps.",
    "Non-Medical Scope: All recommendations and health guidance are general environmental information and must never be used for clinical diagnosis or medical treatment.",
  ];

  if (primarySnapshot.missing_fields.length > 0) {
    uncertaintyAndLimitations.push(
      `Missing Live Variables Disclosed: ${primarySnapshot.missing_fields.join(", ")}.`
    );
  }
  for (const notice of unsupportedDomains) {
    uncertaintyAndLimitations.push(
      `Unconnected Domain (${notice.domainLabel}): ${notice.reason}`
    );
  }

  const totalDurationMs = Math.max(
    1,
    Math.round(performance.now() - investigationStartedAt)
  );

  const operationalDomainsUsed: string[] = [
    "Air Quality Intelligence (CAMS Global)",
  ];
  if (predictiveIntel) {
    operationalDomainsUsed.push("Environmental Risk Intelligence");
  }
  if (historicalBaseline || historicalCityComp) {
    operationalDomainsUsed.push("Historical Environmental Trends");
  }
  if (classification.requiresMultiCity) {
    operationalDomainsUsed.push("Location-Based Multi-City Insights");
  }

  steps[5].status = "completed";
  steps[5].summary = `Verified provenance across ${operationalDomainsUsed.length} operational domain(s) with ${uncertaintyAndLimitations.length} explicit boundary disclosures.`;
  emitProgress();

  const investigationTrace: AgentInvestigationTrace = {
    investigationId,
    objective: question.trim(),
    objectiveCategory: classification.categoryLabel,
    targetLocation: selectedLocation,
    scopeLabel,
    operationalDomainsUsed,
    unsupportedDomainsDetected: unsupportedDomains,
    steps,
    executedTools,
    deterministicFindings,
    reasoningSummary: `Grounded in ${succeededToolsCount} verified FastAPI retrieval tool(s) for ${scopeLabel}. ${baselineComparisonLabel}. Synthesized via Firebase AI Logic (${assistantResponse.inference_source ?? "IN_CLOUD"} • ${assistantResponse.model}).`,
    uncertaintyAndLimitations,
    completedAt: assistantResponse.generated_at,
    totalDurationMs,
  };

  const enrichedResponse: AssistantResponse = {
    ...assistantResponse,
    investigation: investigationTrace,
  };

  saveRecentInvestigationSummary(enrichedResponse);

  return enrichedResponse;
}

export function loadRecentInvestigations(): SavedInvestigationSummary[] {
  if (typeof window === "undefined") {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(RECENT_INVESTIGATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.slice(0, MAX_SAVED_INVESTIGATIONS) as SavedInvestigationSummary[];
  } catch {
    return [];
  }
}

export function loadSavedInvestigationById(
  investigationId: string
): AssistantResponse | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(SAVED_DOSSIERS_STORAGE_KEY);
    if (!raw) return null;

    const saved = JSON.parse(raw);
    const response = saved[investigationId] as AssistantResponse | undefined;

    if (response?.investigation?.investigationId !== investigationId) {
      return null;
    }

    return response;
  } catch {
    return null;
  }
}

export function saveRecentInvestigationSummary(
  response: AssistantResponse
): SavedInvestigationSummary[] {
  if (typeof window === "undefined" || !response.investigation) {
    return [];
  }
  try {
    const trace = response.investigation;
    const summaryItem: SavedInvestigationSummary = {
      investigationId: trace.investigationId,
      objective: trace.objective,
      objectiveCategory: trace.objectiveCategory,
      locationDisplayName: response.location.display_name,
      locationId: response.location.id,
      inferenceSource: response.inference_source ?? "IN_CLOUD",
      model: response.model,
      currentUsAqi: trace.deterministicFindings.currentUsAqi,
      currentAqiBand: trace.deterministicFindings.currentAqiBand,
      peakForecast24hRisk: trace.deterministicFindings.peakForecast24hRisk,
      toolsExecutedCount: trace.executedTools.filter(
        (t) => t.status === "succeeded"
      ).length,
      headlineFinding: response.sections.ai_interpretation.slice(0, 180),
      completedAt: trace.completedAt,
    };

    const existing = loadRecentInvestigations().filter(
      (item) => item.investigationId !== summaryItem.investigationId
    );
    const updated = [summaryItem, ...existing].slice(
      0,
      MAX_SAVED_INVESTIGATIONS
    );
    window.localStorage.setItem(
      RECENT_INVESTIGATIONS_STORAGE_KEY,
      JSON.stringify(updated)
    );

    try {
      const rawDossiers = window.localStorage.getItem(
        SAVED_DOSSIERS_STORAGE_KEY
      );
      const dossiers = rawDossiers ? JSON.parse(rawDossiers) : {};

      dossiers[trace.investigationId] = response;

      const retainedDossiers = Object.fromEntries(
        updated
          .filter((item) => dossiers[item.investigationId])
          .map((item) => [item.investigationId, dossiers[item.investigationId]])
      );

      window.localStorage.setItem(
        SAVED_DOSSIERS_STORAGE_KEY,
        JSON.stringify(retainedDossiers)
      );
    } catch (storageError) {
      console.warn("ATMOSYN could not persist the full dossier:", storageError);
    }

    return updated;
  } catch {
    return [];
  }
}
