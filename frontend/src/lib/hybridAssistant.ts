"use client";

/**
 * ATMOSYN Hybrid Environmental Intelligence Assistant (`firebase/ai`).
 *
 * Uses official Firebase AI Logic Web SDK (`getAI`, `getGenerativeModel`,
 * `model.initializeDeviceModel()`, `InferenceMode.PREFER_ON_DEVICE`, `GoogleAIBackend`,
 * `Schema`) to run grounded environmental intelligence locally on Desktop Chrome 139+
 * (Gemini Nano) with automatic fallback to Cloud Gemini (`gemini-3.5-flash-lite` default).
 *
 * Lifecycle rules:
 * - Uses `model.initializeDeviceModel(onDownloadProgress)` exclusively for device-model
 *   initialization and download monitoring (never calling `window.LanguageModel.create()`
 *   manually outside Firebase AI Logic).
 * - Preserves the strict five-section response contract:
 *   1. verified_data_summary
 *   2. forecast_context
 *   3. ai_interpretation
 *   4. general_health_guidance
 *   5. model_limitations_notice
 */

import {
  AIError,
  getGenerativeModel,
  InferenceMode,
  InferenceSource,
  Schema,
  type GenerativeModel,
  type HybridParams,
  type LanguageModelCreateOptions,
} from "firebase/ai";
import {
  getFirebaseAIClient,
  getFirebaseReadinessSummary,
} from "@/lib/firebase";
import { fetchLiveAirQuality } from "@/lib/api";
import { FALLBACK_LOCATIONS } from "@/lib/demoFallback";
import type {
  AirQualityResponse,
  AssistantMode,
  AssistantResponse,
  DataAttribution,
  HistoricalAirQualityResponse,
  HistoricalCityComparisonResponse,
  HybridInferenceSourceLabel,
  LocationOption,
  PollutantCode,
  PredictiveIntelligenceResponse,
  StructuredAssistantSections,
  UnsupportedDomainNotice,
  VerifiedCitySnapshot,
  VerifiedForecastSummary,
  VerifiedPollutantSnapshot,
} from "@/types/dashboard";

export type LocalModelAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported";

interface ChromeLanguageModelReadOnlyProbe {
  availability: (
    options?: LanguageModelCreateOptions
  ) => Promise<"available" | "downloadable" | "downloading" | "unavailable">;
}

declare global {
  interface Window {
    LanguageModel?: ChromeLanguageModelReadOnlyProbe;
    __ATMOSYN_INFERENCE_TIMEOUT_MS__?: number;
  }
}

export const DEFAULT_ON_DEVICE_TIMEOUT_MS = 25_000;
export const DEFAULT_CLOUD_TIMEOUT_MS = 25_000;

function resolveInferenceTimeoutMs(defaultMs: number): number {
  if (
    typeof window !== "undefined" &&
    typeof window.__ATMOSYN_INFERENCE_TIMEOUT_MS__ === "number" &&
    window.__ATMOSYN_INFERENCE_TIMEOUT_MS__ > 0
  ) {
    return window.__ATMOSYN_INFERENCE_TIMEOUT_MS__;
  }
  return defaultMs;
}

function createAbortError(): Error {
  if (typeof DOMException !== "undefined") {
    return new DOMException("Investigation canceled by user.", "AbortError");
  }
  const err = new Error("Investigation canceled by user.");
  err.name = "AbortError";
  return err;
}

function isAbortLikeError(err: unknown): boolean {
  if (!err || typeof err !== "object") return false;
  const name = "name" in err ? String((err as { name?: unknown }).name) : "";
  if (name === "AbortError" || name === "CanceledError") return true;
  if (err instanceof HybridAssistantError && err.code === "hybrid_inference_canceled") {
    return true;
  }
  return false;
}

class InferenceTimeoutError extends Error {
  public readonly stage: "on_device" | "in_cloud";
  public readonly timeoutMs: number;

  constructor(stage: "on_device" | "in_cloud", timeoutMs: number) {
    super(
      stage === "on_device"
        ? `On-device inference timed out after ${Math.round(timeoutMs / 1000)}s.`
        : `Cloud Gemini inference timed out after ${Math.round(timeoutMs / 1000)}s.`
    );
    this.name = "InferenceTimeoutError";
    this.stage = stage;
    this.timeoutMs = timeoutMs;
  }
}

function raceWithTimeoutAndAbort<T>(
  promise: Promise<T>,
  timeoutMs: number,
  stage: "on_device" | "in_cloud",
  signal?: AbortSignal
): Promise<T> {
  if (signal?.aborted) {
    // Prevent unhandled rejection if the underlying promise later rejects
    promise.catch(() => undefined);
    return Promise.reject(createAbortError());
  }

  return new Promise<T>((resolve, reject) => {
    let settled = false;

    const cleanup = () => {
      clearTimeout(timerId);
      if (signal) {
        signal.removeEventListener("abort", onAbort);
      }
    };

    const onAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(createAbortError());
    };

    const timerId = setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(new InferenceTimeoutError(stage, timeoutMs));
    }, timeoutMs);

    if (signal) {
      signal.addEventListener("abort", onAbort, { once: true });
    }

    promise.then(
      (value) => {
        if (settled) return;
        settled = true;
        cleanup();
        resolve(value);
      },
      (err) => {
        if (settled) return;
        settled = true;
        cleanup();
        reject(err);
      }
    );
  });
}

export class HybridAssistantError extends Error {
  public readonly code: string;
  public readonly isUnavailable: boolean;
  public readonly isNetworkError: boolean;

  constructor(
    message: string,
    code = "hybrid_assistant_error",
    options?: { isUnavailable?: boolean; isNetworkError?: boolean }
  ) {
    super(message);
    this.name = "HybridAssistantError";
    this.code = code;
    this.isUnavailable = Boolean(options?.isUnavailable);
    this.isNetworkError = Boolean(options?.isNetworkError);
  }
}

const DEFAULT_ATTRIBUTION: DataAttribution = {
  provider_attribution:
    "Weather and air quality data by Open-Meteo.com (https://open-meteo.com/en/docs/air-quality-api)",
  cams_attribution:
    "Contains modified Copernicus Atmosphere Monitoring Service (CAMS) information (https://atmosphere.copernicus.eu/).",
  sources: [
    "Open-Meteo Air Quality API",
    "Copernicus Atmosphere Monitoring Service (CAMS) Global",
  ],
};

/**
 * Five-section structured JSON schema enforced for both Cloud Gemini (`responseSchema`)
 * and On-Device Gemini Nano (`responseConstraint`).
 */
export const FIVE_SECTION_RESPONSE_SCHEMA = Schema.object({
  properties: {
    verified_data_summary: Schema.string({
      description:
        "Factual summary citing exact verified Open-Meteo CAMS Global model values, units, and timestamps (or explicit unavailability).",
    }),
    forecast_context: Schema.string({
      description:
        "Factual summary of strictly future forecast hours (> observation_time) or explicit statement when forecast data is unavailable.",
    }),
    ai_interpretation: Schema.string({
      description:
        "Clear, grounded environmental intelligence answer to the user's question based strictly on verified model context.",
    }),
    general_health_guidance: Schema.string({
      description:
        "General informational environmental health precautions (non-medical; no diagnosis, clinical treatment, or medication advice).",
    }),
    model_limitations_notice: Schema.string({
      description:
        "Concise disclosure that CAMS Global represents an ~0.4° (~45 km) regional grid with 3-hourly native resolution interpolated to 1-hourly timestamps, not physical roadside or indoor sensors.",
    }),
  },
});

/**
 * On-device creation options passed to Firebase AI Logic `onDeviceParams.createOptions`.
 * Note: `monitor` is intentionally omitted here because Firebase's `model.initializeDeviceModel(cb)`
 * attaches its own `downloadprogress` monitor when `createOptions.monitor` is unset.
 */
const ON_DEVICE_CREATE_OPTIONS: LanguageModelCreateOptions = {
  temperature: 0.2,
  topK: 8,
  expectedInputs: [{ type: "text" }],
};

let cachedHybridModel: GenerativeModel | null = null;
let cachedCloudFallbackModel: GenerativeModel | null = null;
let cachedHybridModelName: string | null = null;

function buildSystemInstruction(): string {
  return [
    "You are ATMOSYN, an environmental intelligence assistant powered by Firebase AI Logic Hybrid Inference.",
    "You MUST follow every rule below strictly:",
    "1. GROUNDING ONLY: Use ONLY the verified Open-Meteo CAMS Global atmospheric model data supplied in the JSON context. NEVER invent, guess, or fabricate AQI numbers, pollutant concentrations, timestamps, or forecast hours.",
    "2. MISSING DATA HONESTY: If any pollutant, AQI, or future forecast field is null or marked 'unavailable', explicitly state that it is unavailable. Never substitute demo or assumed numbers.",
    "3. FORECAST HONESTY: For activity planning, reference ONLY actual future forecast timestamps and AQI values present in the context. Never invent a 'safe hour' if future forecast data is unavailable or shows elevated AQI across all available hours.",
    "4. MODEL LIMITATIONS: Open-Meteo CAMS Global outputs are atmospheric composition model estimates (~0.4° / ~45 km spatial grid, 3-hourly native model resolution interpolated to 1-hourly API timestamps). NEVER describe them as physical roadside sensor measurements or measured indoor AQI.",
    "5. MEDICAL SAFETY: Provide only general informational environmental health guidance. NEVER provide medical diagnosis, clinical treatment instructions, or medication/dosage advice.",
    "6. SINGLE-TURN JSON CONTRACT: Respond ONLY with a valid JSON object containing these exact 5 non-empty string keys (no markdown code fences):",
    '{"verified_data_summary":"...","forecast_context":"...","ai_interpretation":"...","general_health_guidance":"...","model_limitations_notice":"..."}',
  ].join("\n");
}

/**
 * Return the singleton Firebase AI Logic `GenerativeModel` configured with
 * `InferenceMode.PREFER_ON_DEVICE` so `model.initializeDeviceModel()` and
 * `model.generateContent()` share the same `ChromeAdapter` lifecycle state.
 */
export function getHybridGenerativeModel(): {
  model: GenerativeModel;
  cloudFallbackModel: GenerativeModel;
  cloudModelName: string;
} {
  const { ai, cloudModelName } = getFirebaseAIClient();

  if (
    cachedHybridModel &&
    cachedCloudFallbackModel &&
    cachedHybridModelName === cloudModelName
  ) {
    return {
      model: cachedHybridModel,
      cloudFallbackModel: cachedCloudFallbackModel,
      cloudModelName,
    };
  }

  const inCloudParams = {
    model: cloudModelName,
    systemInstruction: buildSystemInstruction(),
    generationConfig: {
      temperature: 0.2,
      responseMimeType: "application/json",
      responseSchema: FIVE_SECTION_RESPONSE_SCHEMA,
    },
  };

  const hybridParams: HybridParams = {
    mode: InferenceMode.PREFER_ON_DEVICE,
    inCloudParams,
    onDeviceParams: {
      createOptions: ON_DEVICE_CREATE_OPTIONS,
      promptOptions: {
        responseConstraint: FIVE_SECTION_RESPONSE_SCHEMA,
      },
    },
  };

  cachedHybridModel = getGenerativeModel(ai, hybridParams);
  cachedCloudFallbackModel = getGenerativeModel(ai, {
    mode: InferenceMode.ONLY_IN_CLOUD,
    inCloudParams,
  });
  cachedHybridModelName = cloudModelName;
  return {
    model: cachedHybridModel,
    cloudFallbackModel: cachedCloudFallbackModel,
    cloudModelName,
  };
}

export function resetHybridModelSingleton(): void {
  cachedHybridModel = null;
  cachedCloudFallbackModel = null;
  cachedHybridModelName = null;
}

/**
 * Passive, read-only availability check (`window.LanguageModel.availability`)
 * that never calls `create()` or starts downloads without user interaction.
 */
export async function checkLocalGeminiNanoAvailability(): Promise<LocalModelAvailability> {
  if (typeof window === "undefined" || !window.LanguageModel) {
    return "unsupported";
  }

  try {
    const status = await window.LanguageModel.availability(ON_DEVICE_CREATE_OPTIONS);
    if (
      status === "available" ||
      status === "downloadable" ||
      status === "downloading" ||
      status === "unavailable"
    ) {
      return status;
    }
    return "unavailable";
  } catch {
    return "unavailable";
  }
}

/**
 * Official Firebase AI Logic device-model initialization lifecycle (`model.initializeDeviceModel()`).
 * MUST be invoked from an explicit end-user interaction (e.g., button click or form submit).
 * Reports download progress percentage (`0..100`) from Firebase's `progressValue` (`0..1`).
 */
export async function initializeLocalGeminiNanoModel(
  onProgress?: (percent: number) => void
): Promise<LocalModelAvailability> {
  const readiness = getFirebaseReadinessSummary();
  if (!readiness.configured) {
    throw new HybridAssistantError(
      readiness.message,
      "hybrid_assistant_unconfigured",
      { isUnavailable: true }
    );
  }

  const preStatus = await checkLocalGeminiNanoAvailability();
  if (preStatus === "unsupported" || preStatus === "unavailable") {
    return preStatus;
  }

  onProgress?.(preStatus === "available" ? 100 : 0);

  try {
    const { model } = getHybridGenerativeModel();
    await model.initializeDeviceModel((progressValue: number) => {
      const normalized =
        progressValue <= 1 ? progressValue * 100 : progressValue;
      const pct = Math.max(0, Math.min(100, Math.round(normalized)));
      onProgress?.(pct);
    });
    onProgress?.(100);
    return await checkLocalGeminiNanoAvailability();
  } catch {
    return "unavailable";
  }
}

function summarizeForecast(aq: AirQualityResponse | null): VerifiedForecastSummary {
  const points = aq?.hourly_forecast?.points ?? [];
  if (points.length === 0) {
    return {
      hours_available: 0,
      first_forecast_time: null,
      last_forecast_time: null,
      min_forecast_aqi: null,
      max_forecast_aqi: null,
      lowest_aqi_timestamp: null,
      highest_aqi_timestamp: null,
    };
  }

  const validPairs = points.filter(
    (pt): pt is typeof pt & { us_aqi: number } => pt.us_aqi !== null
  );

  let minAqi: number | null = null;
  let maxAqi: number | null = null;
  let minTime: string | null = null;
  let maxTime: string | null = null;

  for (const pt of validPairs) {
    if (minAqi === null || pt.us_aqi < minAqi) {
      minAqi = pt.us_aqi;
      minTime = pt.time;
    }
    if (maxAqi === null || pt.us_aqi > maxAqi) {
      maxAqi = pt.us_aqi;
      maxTime = pt.time;
    }
  }

  return {
    hours_available: points.length,
    first_forecast_time: points[0].time,
    last_forecast_time: points[points.length - 1].time,
    min_forecast_aqi: minAqi,
    max_forecast_aqi: maxAqi,
    lowest_aqi_timestamp: minTime,
    highest_aqi_timestamp: maxTime,
  };
}

export function buildVerifiedCitySnapshot(
  location: LocationOption,
  aq: AirQualityResponse | null,
  errorNotice: string | null = null
): VerifiedCitySnapshot {
  if (!aq) {
    const emptyPollutants: VerifiedPollutantSnapshot[] = (
      ["PM2.5", "PM10", "NO2", "O3", "SO2"] as PollutantCode[]
    ).map((code) => ({
      code,
      value: null,
      unit: "µg/m³",
      status: "unavailable",
    }));

    return {
      location,
      data_status: "unavailable",
      data_label: "DATA UNAVAILABLE",
      observation_time: null,
      retrieval_time: null,
      timezone: location.timezone,
      us_aqi: null,
      aqi_band: null,
      pollutants: emptyPollutants,
      forecast_summary: summarizeForecast(null),
      missing_fields: [
        "us_aqi",
        "PM2.5",
        "PM10",
        "NO2",
        "O3",
        "SO2",
        "hourly_forecast",
      ],
      error_notice: errorNotice ?? "Live provider data is currently unavailable.",
    };
  }

  const rawPollutants = [aq.pm2_5, aq.pm10, aq.no2, aq.o3, aq.so2];
  const pollutants: VerifiedPollutantSnapshot[] = rawPollutants.map((p) => ({
    code: p.code,
    value: p.status === "available" ? p.value : null,
    unit: p.unit,
    status: p.status,
  }));

  const missingFields: string[] = [];
  if (aq.aqi.status !== "available" || aq.aqi.value === null) {
    missingFields.push("us_aqi");
  }
  for (const p of pollutants) {
    if (p.status !== "available" || p.value === null) {
      missingFields.push(p.code);
    }
  }
  if (!aq.hourly_forecast.points || aq.hourly_forecast.points.length === 0) {
    missingFields.push("hourly_forecast");
  }

  return {
    location: aq.location,
    data_status: "available",
    data_label: aq.data_label,
    observation_time: aq.observation_time,
    retrieval_time: aq.retrieval_time,
    timezone: aq.timezone,
    us_aqi: aq.aqi.status === "available" ? aq.aqi.value : null,
    aqi_band: aq.aqi.status === "available" ? aq.aqi.band : null,
    pollutants,
    forecast_summary: summarizeForecast(aq),
    missing_fields: missingFields,
    error_notice: null,
  };
}

function buildSingleTurnGroundedPrompt(params: {
  mode: AssistantMode;
  question: string;
  pollutantCode?: PollutantCode | null;
  primaryAq: AirQualityResponse | null;
  primarySnapshot: VerifiedCitySnapshot;
  cityComparisons: VerifiedCitySnapshot[];
  predictiveIntelligence?: PredictiveIntelligenceResponse | null;
  historicalBaseline?: HistoricalAirQualityResponse | null;
  historicalCityComparison?: HistoricalCityComparisonResponse | null;
  unsupportedDomains?: UnsupportedDomainNotice[];
}): string {
  const {
    mode,
    question,
    pollutantCode,
    primaryAq,
    primarySnapshot,
    cityComparisons,
    predictiveIntelligence,
    historicalBaseline,
    historicalCityComparison,
    unsupportedDomains,
  } = params;

  const contextPayload: Record<string, unknown> = {
    mode,
    selected_location: primarySnapshot,
    model_provenance: {
      data_label: "LIVE PROVIDER DATA — MODEL-BASED ESTIMATE",
      provider: "Open-Meteo Air Quality API (CAMS Global)",
      spatial_resolution: "Approximately 0.4° (~45 km)",
      source_temporal_resolution: "3-hourly underlying atmospheric model output",
      api_timestamp_interval:
        "1-hourly interpolated API timestamps (not independent hourly physical sensor measurements)",
      is_physical_station_measurement: false,
    },
    future_hourly_forecast_points:
      primaryAq?.hourly_forecast?.points?.slice(0, 12) ?? [],
  };

  if (predictiveIntelligence && !predictiveIntelligence.is_demo_data) {
    contextPayload.deterministic_predictive_intelligence = {
      peak_forecast_risk: predictiveIntelligence.daily_summary.peak_forecast_risk,
      peak_aqi: predictiveIntelligence.daily_summary.peak_aqi,
      peak_time: predictiveIntelligence.daily_summary.peak_time,
      better_windows: predictiveIntelligence.better_windows,
      risk_windows: predictiveIntelligence.risk_windows,
      data_quality_tier: predictiveIntelligence.data_quality.tier,
      completeness_percent: predictiveIntelligence.data_quality.completeness_percent,
    };
  }

  if (historicalBaseline && !historicalBaseline.is_demo_data) {
    contextPayload.historical_7d_baseline = {
      range_days: historicalBaseline.range_days,
      start_date: historicalBaseline.start_date,
      end_date: historicalBaseline.end_date,
      avg_us_aqi: historicalBaseline.period_summary.avg_us_aqi,
      max_us_aqi: historicalBaseline.period_summary.max_us_aqi,
      min_us_aqi: historicalBaseline.period_summary.min_us_aqi,
      avg_pm2_5: historicalBaseline.period_summary.avg_pm2_5,
      completeness_percent: historicalBaseline.data_completeness_percent,
      storage_origin: historicalBaseline.origin.storage_origin,
    };
  }

  if (historicalCityComparison && !historicalCityComparison.is_demo_data) {
    contextPayload.historical_4city_comparison = historicalCityComparison.cities.map(
      (c) => ({
        location_id: c.location.id,
        display_name: c.location.display_name,
        status: c.status,
        avg_us_aqi_7d: c.period_summary?.avg_us_aqi ?? null,
        max_us_aqi_7d: c.period_summary?.max_us_aqi ?? null,
        completeness_percent: c.period_summary?.completeness_percent ?? null,
      })
    );
  }

  if (unsupportedDomains && unsupportedDomains.length > 0) {
    contextPayload.unsupported_domains_requested = unsupportedDomains.map(
      (d) => ({
        domain: d.domainLabel,
        boundary_rule: d.reason,
      })
    );
  }

  if (mode === "city_comparison") {
    contextPayload.all_configured_cities = cityComparisons;
  }

  const modeDirectives: Record<AssistantMode, string> = {
    ask: "Task: Answer the user's environmental air-quality question directly using strictly the verified data context.",
    activity_planner:
      "Task: Provide a practical, family-focused daily routine and low-emission activity plan (children's play, school commute, outdoor exercise/errands, elderly precautions, avoiding generator exhaust/open burning/idling, and indoor ventilation timing) citing ONLY actual future forecast timestamps and AQI values in `future_hourly_forecast_points`.",
    pollutant_education: `Task: Explain the requested pollutant(s) (focus: ${
      pollutantCode || "PM2.5, PM10, NO2, O3, SO2"
    }) in accessible plain language linked to the verified current model readings (or explicit unavailability).`,
    city_comparison:
      "Task: Compare Lagos, Abuja, Nairobi, and Accra using strictly the verified snapshots in `all_configured_cities`, including each city's observation timestamp, US AQI, and any unavailable fields.",
  };

  return [
    buildSystemInstruction(),
    "",
    modeDirectives[mode],
    "",
    `USER QUESTION:\n${question.trim()}`,
    "",
    `VERIFIED BACKEND ENVIRONMENTAL CONTEXT (JSON):\n${JSON.stringify(contextPayload)}`,
  ].join("\n");
}

function parseFiveSectionJson(rawText: string): StructuredAssistantSections {
  let cleaned = rawText.trim();
  if (!cleaned) {
    throw new HybridAssistantError(
      "Hybrid inference returned an empty response payload.",
      "assistant_malformed_response"
    );
  }

  const fenceMatch = cleaned.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  } else {
    const firstBrace = cleaned.indexOf("{");
    const lastBrace = cleaned.lastIndexOf("}");
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      cleaned = cleaned.slice(firstBrace, lastBrace + 1);
    }
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    throw new HybridAssistantError(
      "ATMOSYN could not parse a valid 5-section JSON response from the model.",
      "assistant_malformed_response"
    );
  }

  const requiredKeys: Array<keyof StructuredAssistantSections> = [
    "verified_data_summary",
    "forecast_context",
    "ai_interpretation",
    "general_health_guidance",
    "model_limitations_notice",
  ];

  const missingKeys = requiredKeys.filter(
    (k) => typeof parsed[k] !== "string" || !(parsed[k] as string).trim()
  );

  if (missingKeys.length > 0) {
    throw new HybridAssistantError(
      `Structured response missing required sections: ${missingKeys.join(", ")}.`,
      "assistant_malformed_response"
    );
  }

  return {
    verified_data_summary: (parsed.verified_data_summary as string).trim(),
    forecast_context: (parsed.forecast_context as string).trim(),
    ai_interpretation: (parsed.ai_interpretation as string).trim(),
    general_health_guidance: (parsed.general_health_guidance as string).trim(),
    model_limitations_notice: (parsed.model_limitations_notice as string).trim(),
  };
}

function normalizeInferenceSource(
  rawSource: string | undefined
): {
  label: HybridInferenceSourceLabel;
  raw: "on_device" | "in_cloud";
} {
  if (
    rawSource === InferenceSource.ON_DEVICE ||
    rawSource?.toLowerCase() === "on_device"
  ) {
    return { label: "ON_DEVICE", raw: "on_device" };
  }
  if (
    rawSource === InferenceSource.IN_CLOUD ||
    rawSource?.toLowerCase() === "in_cloud"
  ) {
    return { label: "IN_CLOUD", raw: "in_cloud" };
  }
  throw new HybridAssistantError(
    "Firebase AI Logic response did not include a valid inferenceSource.",
    "missing_inference_source"
  );
}

export interface GenerateHybridInsightsParams {
  selectedLocation: LocationOption;
  mode: AssistantMode;
  question: string;
  pollutantCode?: PollutantCode | null;
  liveAirQuality?: AirQualityResponse | null;
  predictiveIntelligence?: PredictiveIntelligenceResponse | null;
  historicalBaseline?: HistoricalAirQualityResponse | null;
  historicalCityComparison?: HistoricalCityComparisonResponse | null;
  preloadedCityComparisons?: VerifiedCitySnapshot[];
  unsupportedDomains?: UnsupportedDomainNotice[];
  onDownloadProgress?: (percent: number) => void;
  signal?: AbortSignal;
}

/**
 * Execute a single-turn grounded query through Firebase AI Logic with `InferenceMode.PREFER_ON_DEVICE`.
 * Allows Firebase AI Logic to select available on-device Gemini Nano or fall back to Cloud Gemini
 * naturally without blocking on a gigabyte model download, enforces bounded 25s timeouts and
 * AbortSignal cancellation, and exposes `result.response.inferenceSource` directly from Firebase.
 */
export async function generateHybridEnvironmentalInsights(
  params: GenerateHybridInsightsParams
): Promise<AssistantResponse> {
  const {
    selectedLocation,
    mode,
    question,
    pollutantCode,
    liveAirQuality,
    predictiveIntelligence,
    historicalBaseline,
    historicalCityComparison,
    preloadedCityComparisons,
    unsupportedDomains,
    signal,
  } = params;

  if (signal?.aborted) {
    throw createAbortError();
  }

  const readiness = getFirebaseReadinessSummary();
  if (!readiness.configured) {
    throw new HybridAssistantError(
      readiness.message,
      "hybrid_assistant_unconfigured",
      { isUnavailable: true }
    );
  }

  const { model, cloudFallbackModel, cloudModelName } = getHybridGenerativeModel();

  // Check passive read-only local availability so we know whether the primary PREFER_ON_DEVICE
  // attempt is targeting on-device Gemini Nano or routing straight to Cloud Gemini.
  const localAvailability = await checkLocalGeminiNanoAvailability();
  if (signal?.aborted) {
    throw createAbortError();
  }
  const primaryStage: "on_device" | "in_cloud" =
    localAvailability === "available" ? "on_device" : "in_cloud";

  // 1. Resolve verified environmental data from FastAPI backend (reuse live dashboard state or fetch fresh)
  let primaryAq: AirQualityResponse | null =
    liveAirQuality && liveAirQuality.location.id === selectedLocation.id
      ? liveAirQuality
      : null;
  let primaryErrorNotice: string | null = null;

  if (!primaryAq) {
    try {
      primaryAq = await fetchLiveAirQuality(selectedLocation.id, signal);
    } catch (err) {
      if (isAbortLikeError(err) || signal?.aborted) {
        throw createAbortError();
      }
      primaryErrorNotice =
        err instanceof Error
          ? err.message
          : "Live Open-Meteo model data is currently unavailable.";
    }
  }

  if (signal?.aborted) {
    throw createAbortError();
  }

  const primarySnapshot = buildVerifiedCitySnapshot(
    selectedLocation,
    primaryAq,
    primaryErrorNotice
  );

  // 2. For 4-city comparison mode, gather verified snapshots across all 4 canonical cities
  const cityComparisons: VerifiedCitySnapshot[] = [];
  if (mode === "city_comparison") {
    if (preloadedCityComparisons && preloadedCityComparisons.length > 0) {
      cityComparisons.push(...preloadedCityComparisons);
    } else {
      for (const loc of FALLBACK_LOCATIONS) {
        if (signal?.aborted) {
          throw createAbortError();
        }
        if (loc.id === selectedLocation.id) {
          cityComparisons.push(primarySnapshot);
          continue;
        }
        try {
          const cityAq = await fetchLiveAirQuality(loc.id, signal);
          cityComparisons.push(buildVerifiedCitySnapshot(loc, cityAq));
        } catch (err) {
          if (isAbortLikeError(err) || signal?.aborted) {
            throw createAbortError();
          }
          cityComparisons.push(
            buildVerifiedCitySnapshot(
              loc,
              null,
              err instanceof Error ? err.message : "City model data unavailable."
            )
          );
        }
      }
    }
  }

  const singleTurnPrompt = buildSingleTurnGroundedPrompt({
    mode,
    question,
    pollutantCode,
    primaryAq,
    primarySnapshot,
    cityComparisons,
    predictiveIntelligence,
    historicalBaseline,
    historicalCityComparison,
    unsupportedDomains,
  });

  const onDeviceTimeoutMs = resolveInferenceTimeoutMs(DEFAULT_ON_DEVICE_TIMEOUT_MS);
  const cloudTimeoutMs = resolveInferenceTimeoutMs(DEFAULT_CLOUD_TIMEOUT_MS);
  const startedAt = performance.now();

  try {
    let result;
    try {
      const primaryTimeoutMs =
        primaryStage === "on_device" ? onDeviceTimeoutMs : cloudTimeoutMs;
      result = await raceWithTimeoutAndAbort(
        model.generateContent(singleTurnPrompt, { timeout: primaryTimeoutMs }),
        primaryTimeoutMs,
        primaryStage,
        signal
      );

      if (signal?.aborted) {
        throw createAbortError();
      }

      const candidateText = result.response.text();
      if (
        result.response.inferenceSource === InferenceSource.ON_DEVICE &&
        candidateText.includes("On-device model is not available in Chromium")
      ) {
        result = await raceWithTimeoutAndAbort(
          cloudFallbackModel.generateContent(singleTurnPrompt, {
            timeout: cloudTimeoutMs,
          }),
          cloudTimeoutMs,
          "in_cloud",
          signal
        );
      }
    } catch (primaryErr) {
      // Never start cloud fallback after explicit user cancellation
      if (isAbortLikeError(primaryErr) || signal?.aborted) {
        throw createAbortError();
      }

      const isOnDeviceTimeout =
        primaryErr instanceof InferenceTimeoutError &&
        primaryErr.stage === "on_device";

      const primaryMsg =
        primaryErr instanceof Error ? primaryErr.message.toLowerCase() : "";
      const isOnDeviceQuotaOrRuntimeError =
        primaryMsg.includes("input is too large") ||
        primaryMsg.includes("quota") ||
        primaryMsg.includes("on-device") ||
        primaryMsg.includes("languagemodel");

      if (isOnDeviceTimeout || isOnDeviceQuotaOrRuntimeError) {
        result = await raceWithTimeoutAndAbort(
          cloudFallbackModel.generateContent(singleTurnPrompt, {
            timeout: cloudTimeoutMs,
          }),
          cloudTimeoutMs,
          "in_cloud",
          signal
        );
      } else {
        throw primaryErr;
      }
    }

    if (signal?.aborted) {
      throw createAbortError();
    }

    const latencyMs = Math.max(1, Math.round(performance.now() - startedAt));

    const rawText = result.response.text();
    const sections = parseFiveSectionJson(rawText);
    const sourceInfo = normalizeInferenceSource(result.response.inferenceSource);

    const activeModelLabel =
      sourceInfo.label === "ON_DEVICE"
        ? "gemini-nano (on-device)"
        : cloudModelName;

    return {
      status: "ok",
      mode,
      model: activeModelLabel,
      location: selectedLocation,
      question: question.trim(),
      generated_at: new Date().toISOString().replace(/\.\d{3}Z$/, "Z"),
      sections,
      verified_context: primarySnapshot,
      city_comparisons: cityComparisons,
      provenance: primaryAq?.provenance ?? null,
      attribution: primaryAq?.attribution ?? DEFAULT_ATTRIBUTION,
      is_ai_generated: true,
      disclaimer:
        "AI-generated environmental interpretation grounded strictly in verified Open-Meteo CAMS Global model estimates. General health information only; not medical advice.",
      inference_source: sourceInfo.label,
      raw_inference_source: sourceInfo.raw,
      inference_mode: "prefer_on_device",
      latency_ms: latencyMs,
    };
  } catch (err) {
    if (isAbortLikeError(err) || signal?.aborted) {
      throw createAbortError();
    }

    if (err instanceof HybridAssistantError) {
      throw err;
    }

    if (err instanceof InferenceTimeoutError) {
      throw new HybridAssistantError(
        `Hybrid inference timed out after ${Math.round(err.timeoutMs / 1000)} seconds while awaiting Cloud Gemini (${cloudModelName}). Verify your internet connection and Firebase AI Logic status, then try again.`,
        "hybrid_inference_timeout",
        { isNetworkError: true }
      );
    }

    const message =
      err instanceof Error ? err.message : "Hybrid inference request failed.";
    const lower = message.toLowerCase();

    const isNetworkError =
      (err instanceof AIError && err.code === "fetch-error") ||
      lower.includes("fetch") ||
      lower.includes("network") ||
      lower.includes("failed to fetch") ||
      lower.includes("offline");

    if (isNetworkError) {
      throw new HybridAssistantError(
        "Unable to complete inference: local Gemini Nano was unavailable for this request and the cloud Gemini fallback could not be reached due to a network error.",
        "hybrid_network_error",
        { isNetworkError: true }
      );
    }

    const isUnavailable =
      (err instanceof AIError &&
        (err.code === "api-not-enabled" ||
          err.code === "no-api-key" ||
          err.code === "no-project-id" ||
          err.code === "no-app-id" ||
          err.code === "unsupported")) ||
      lower.includes("app check") ||
      lower.includes("unconfigured");

    throw new HybridAssistantError(
      `Hybrid inference failed: ${message}`,
      isUnavailable ? "hybrid_assistant_unavailable" : "hybrid_inference_error",
      { isUnavailable }
    );
  }
}
