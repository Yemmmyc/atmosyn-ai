# ATMOSYN — AIRWISE Evolution and Product Independence Assessment

**Audit Date:** 2026-11-29  
**Primary Project Under Review:** `C:\Projects\atmosyn-ai` (**ATMOSYN**)  
**Historical Reference Project:** `C:\Projects\airwise-ai` (**AIRWISE AI** — inspected strictly read-only)  
**Audit Context:** `#BuildHybridAI 2026` Hackathon — Source-to-Product Evolution, Architectural Independence, Hybrid AI Compliance, and Technical Debt Audit

---

## Epistemic Status Legend

Throughout this assessment, every material statement is tagged with one of four verification labels:

- **[CONFIRMED FINDING]** — Directly verified from source files, configuration files, test suites, or Git metadata in `C:\Projects\atmosyn-ai` and `C:\Projects\airwise-ai`, with file paths and line numbers cited.
- **[INFERENCE]** — Logical conclusion derived from comparing timestamps, divergence points, code execution paths, or runtime error-handling branches across both repositories.
- **[RECOMMENDATION]** — Actionable engineering, architectural, or submission change proposed for approval (no project files were modified during this audit).
- **[UNVERIFIED]** — External state (e.g., remote cloud consoles, live Chrome 139+ hardware execution of Gemini Nano weights, or remote GitHub/Render/Vercel dashboards) that cannot be verified purely from local repository inspection without running live cloud calls or modifying state.

---

## 1. Executive Summary

### 1.1 High-Level Verdict

**[CONFIRMED FINDING]** **ATMOSYN** is a genuine, substantial architectural evolution of **AIRWISE AI** in its **client-side AI runtime, autonomous agent orchestration, hybrid cloud/database persistence, and platform UI experience**, while retaining AIRWISE's **environmental telemetry pipeline, deterministic predictive risk engine, and multi-city historical analytics** largely unchanged at the backend service layer.

Specifically:

1. **Client-Side Hybrid AI Engine (Newly Developed — ~1,110 LoC):** ATMOSYN replaces AIRWISE's server-centric Gemini REST assistant call (`POST /api/v1/assistant/ask`) in the user interface with a dedicated client-side **Firebase AI Logic Hybrid Inference** stack (`frontend/src/lib/firebase.ts` and `frontend/src/lib/hybridAssistant.ts`) built on the official `firebase/ai` and `firebase/app-check` Web SDK (`firebase@^12.5.0`, lockfile `12.19.0`). It configures `InferenceMode.PREFER_ON_DEVICE` with `Gemini Nano` on-device parameters, official `await model.initializeDeviceModel(onProgress)` lifecycle management, structured 5-section JSON schema constraints (`FIVE_SECTION_RESPONSE_SCHEMA`), Firebase App Check (`ReCaptchaEnterpriseProvider` + localhost debug token ordering), `result.response.inferenceSource` (`ON_DEVICE` vs `IN_CLOUD`) provenance telemetry, and an explicit secondary `InferenceMode.ONLY_IN_CLOUD` fallback model (`gemini-3.5-flash-lite`) plus deterministic local synthesis.
2. **Autonomous 6-Step Environmental Agent Coordinator (Newly Developed — 721 LoC):** ATMOSYN introduces `frontend/src/lib/environmentalAgent.ts`, an autonomous multi-tool workflow coordinator that executes a transparent 6-step pipeline (`UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN`), dynamically selects and calls up to 5 real FastAPI retrieval tools, computes deterministic 7-day baseline deltas (`currentUsAqi - hist7dAvg`), enforces honest scope boundaries when asked about 4 unsupported environmental domains, and persists investigation audit trails in `localStorage` (`atmosyn_recent_investigations_v1`).
3. **Platform UI & Extensible Domain Architecture (Newly Developed & Redesigned — ~1,800+ LoC):** ATMOSYN introduces a new platform landing experience (`AtmosynHomeHero.tsx`), an explicit 6-domain registry distinguishing 4 operational domains from 2 planned domains (`EnvironmentalDomainsSection.tsx`), a methodology guide (`AtmosynProductGuide.tsx`), a custom SVG orbital emblem (`AtmosynLogo.tsx`), a redesigned Midnight Blue / Teal / Aqua / Eco-Green visual system (`#101D2A`, `#0B1622`, `#12B8A6`, `#56D6C5`, `#8BCB88`), and a 1,092-line Hybrid AI & Autonomous Agent workspace (`AssistantPanel.tsx`).
4. **Cloud-Ready Historical Persistence (Newly Developed — ~486 LoC added):** ATMOSYN extends AIRWISE's local `SQLiteHistoryStore` in `backend/app/services/history_store.py` with `TursoHistoryStore`, an HTTP-based remote libSQL/Turso adapter using Turso's Hrana v2 `/v2/pipeline` API with 50-row transactional batch upserts.

### 1.2 Critical Gaps, Regressions, and Submission Blockers

At the same time, our code-level comparison identified **five critical issues** that must be understood before hackathon submission or production deployment:

1. **[CONFIRMED FINDING] Missed Upstream Reliability Patch (Fork-Timing Regression):** ATMOSYN forked from AIRWISE *prior* to AIRWISE's Open-Meteo reliability hardening commit (`33818fd` in AIRWISE). Consequently, ATMOSYN **lacks** AIRWISE's `backend/app/core/open_meteo_gate.py` (process-wide 1-in-flight concurrency gate, 200ms request pacing, `Retry-After` parsing, bounded 429/5xx backoff), **lacks** `SingleFlightTTLCache.get_stale()` last-known-good stale fallback in `backend/app/core/ttl_cache.py`, **lacks** multi-coordinate single-request batching (`fetch_open_meteo_air_quality_batch`) in `backend/app/services/open_meteo.py`, and still uses parallel 4-worker threads (`ThreadPoolExecutor(max_workers=4)`) in `backend/app/services/open_meteo_history.py` plus parallel `Promise.all` 4-city tool calls in `frontend/src/lib/environmentalAgent.ts`. Under hackathon judge traffic or multi-tool agent queries, ATMOSYN is significantly more exposed to Open-Meteo HTTP `429 Too Many Requests` rate limiting than the latest AIRWISE codebase.
2. **[CONFIRMED FINDING] Broken E2E Test Selector from Incomplete Identity Rename:** In `frontend/e2e/responsive.spec.ts:140`, the responsive layout test still queries `document.getElementById("airwise-assistant-input")`, whereas `frontend/src/components/AssistantPanel.tsx:631` renamed the element to `id="atmosyn-assistant-input"`. Because `assistantInput` evaluates to `null`, `assistantInputRight` defaults to `0`, causing the viewport containment assertion (`0 <= vp.width + 1`) to pass vacuously without testing the element.
3. **[CONFIRMED FINDING] Residual `airwise` Backend Logger & Legacy Unused Endpoint:** All backend logs in ATMOSYN are still emitted under the `airwise.*` logger hierarchy (`backend/app/core/logging_config.py:38,156,176`). Furthermore, the backend `/api/v1/assistant/ask` and `/api/v1/assistant/status` endpoints (`backend/app/services/gemini_assistant.py`) are no longer called anywhere by the ATMOSYN frontend UI, creating 542 lines of duplicated prompt/fallback logic alongside `frontend/src/lib/hybridAssistant.ts`.
4. **[INFERENCE] Practical On-Device Gemini Nano Context-Overflow Behavior:** While `frontend/src/lib/hybridAssistant.ts` uses genuine Firebase AI Logic `InferenceMode.PREFER_ON_DEVICE`, `environmentalAgent.ts` packs a multi-kilobyte prompt containing system instructions, mode directives, live pollutants, 12 future forecast hours, deterministic predictive risk intelligence, 7-day historical baselines, and 4-city comparisons into a single `generateContent(prompt)` call. When this prompt exceeds Chrome's on-device Gemini Nano token budget, `hybridAssistant.ts:730-753` catches `"input is too large"` / `"quota"` and transparently switches to `cloudFallbackModel` (`InferenceMode.ONLY_IN_CLOUD`), reporting `inferenceSource: "IN_CLOUD"`.
5. **[CONFIRMED FINDING] Hackathon Repository & Submission Readiness Gaps:** `C:\Projects\atmosyn-ai` currently has **zero Git commits** (`git status` shows all files untracked on an unborn `main` branch), **no configured Git remote**, **no open-source `LICENSE` file**, **no public live deployment URL or demo video link** in `README.md`, and an empty `{}` in `firebase.json`.

---

## 2. AIRWISE Original Architecture (Phase 1 Baseline)

**[CONFIRMED FINDING]** Inspection of `C:\Projects\airwise-ai` establishes the baseline architecture from which ATMOSYN evolved.

### 2.1 Original Frontend Architecture (`C:\Projects\airwise-ai\frontend`)
- **Framework & Runtime:** Next.js `16.0.7` (App Router, React `18.3.1`, TypeScript `5.7.2`, Tailwind CSS `3.4.15`).
- **Package Identity:** `"name": "airwise-ai-frontend"`, `"version": "0.1.0"` (`frontend/package.json:2-3`). Notably, AIRWISE has **no** `firebase` dependency in `package.json`.
- **Entry & State Architecture:** `src/app/page.tsx` renders `<DashboardClient />` (`src/components/DashboardClient.tsx`, 1,895 lines), a single-page dashboard managing active location selection (4 preset Nigerian cities: Lagos, Abuja, Port Harcourt, Kano, plus custom search/GPS), a 10-minute auto-refresh timer, metric switching (`us_aqi`, `european_aqi`, `pm2_5`, `pm10`), and degraded/demo banner states.
- **Visual Identity:** Forest-charcoal dark palette (`#0B1415` primary canvas, `#132321` surface cards, `#1A2F2C` elevated surface, `#14B8A6` teal accent, `#29423D` subtle borders) defined in `src/app/globals.css` and `tailwind.config.ts`.

### 2.2 Original Backend Architecture (`C:\Projects\airwise-ai\backend`)
- **Framework:** FastAPI (`>=0.115.0,<1.0.0`), Pydantic v2 (`>=2.9.0`), `pydantic-settings`, `httpx`, and `google-genai` (`>=1.0.0`).
- **Application Lifecycle (`app/main.py`):** Configures structured JSON logging (`configure_logging`), warms the SQLite history store on startup, attaches `RequestObservabilityMiddleware` (`X-Request-ID`, `X-Process-Time-Ms`) and `SecurityHeadersMiddleware` (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cache-Control: no-store` on `/api/*`), and registers CORS + unified JSON error envelopes (`ErrorResponse`).

### 2.3 API Endpoints (`app/api/v1/routes.py` & `app/main.py`)
AIRWISE exposes 10 HTTP endpoints (2 health probes + 8 `/api/v1` routes):
1. `GET /health` and `GET /api/v1/health` — Readiness probe returning `status`, `service`, `version`, and `timestamp`.
2. `GET /api/v1/locations/presets` — Returns the 4 curated city presets (Lagos, Abuja, Port Harcourt, Kano).
3. `GET /api/v1/locations/search?q=&count=` — Open-Meteo Geocoding search proxy with preset fallback.
4. `GET /api/v1/locations/reverse?lat=&lon=` — Nominatim reverse geocoding with nearest-preset Haversine fallback within 90 km.
5. `GET /api/v1/air-quality?lat=&lon=&city=&country=` — Live CAMS air-quality snapshot + hourly forecast + automatic background archiving of hourly points into SQLite + deterministic `predictive_intelligence` computation.
6. `GET /api/v1/history?lat=&lon=&days=&city=&country=` — 7/30/90/365-day historical air-quality series, summary stats, daily series, pollutant breakdown, and anomaly detection.
7. `GET /api/v1/history/compare?days=` — 4-city comparative historical benchmark across Lagos, Abuja, Port Harcourt, and Kano.
8. `GET /api/v1/assistant/status` — Checks whether backend `GEMINI_API_KEY` is configured and verifies the `google-genai` SDK can initialize a client.
9. `POST /api/v1/assistant/ask` — Server-side environmental Q&A endpoint using `google-genai` (`gemini-2.5-flash` default) or deterministic fallback.

### 2.4 Environmental Data Providers & Air-Quality Services (`app/services/open_meteo.py`)
- **Upstream Providers:**
  - Open-Meteo Air Quality API (`https://air-quality-api.open-meteo.com/v1/air-quality`) backed by **Copernicus Atmosphere Monitoring Service (CAMS Global)** reanalysis/forecast for `pm2_5`, `pm10`, `nitrogen_dioxide`, `ozone`, `sulphur_dioxide`, `carbon_monoxide`, `us_aqi`, and `european_aqi`.
  - Open-Meteo Geocoding API (`https://geocoding-api.open-meteo.com/v1/search`).
  - OpenStreetMap Nominatim (`https://nominatim.openstreetmap.org/reverse`).
- **Averages & Windows:** Computes Current Snapshot (closest timestamp to `now_utc`), 6-Hour Near-Term Forecast average, and 24-Hour Trajectory mean + peak hour + trend (`worsening`, `improving`, `stable`).

### 2.5 Historical Data Storage (`app/services/history_store.py` & `app/services/open_meteo_history.py`)
- **SQLite Engine (`SQLiteHistoryStore`):** Embedded SQLite database at `data/airwise_history.db` configured with `PRAGMA journal_mode=WAL`, `PRAGMA synchronous=NORMAL`, `PRAGMA busy_timeout=5000`, and a single table `air_quality_history` keyed by `(location_key, timestamp)` with index `idx_aq_history_loc_time`.
- **Coverage Sufficiency & Backfill:** Requires `coverage_ratio >= 0.65` and span within 18 hours of the requested window; if local SQLite lacks sufficient coverage, queries Open-Meteo's historical air-quality endpoint and upserts the retrieved hourly rows into SQLite.

### 2.6 Caching and Rate-Limit Protection (`app/core/ttl_cache.py` & `app/core/open_meteo_gate.py`)
- **`SingleFlightTTLCache` (`app/core/ttl_cache.py`, 104 lines):** Thread-safe in-memory TTL cache with per-key single-flight locking plus `get_stale(key, max_stale_age_seconds)` to serve expired last-known-good snapshots during upstream outages.
- **`open_meteo_gate.py` (`app/core/open_meteo_gate.py`, 262 lines):** Process-wide single-flight pacing semaphore (max 1 concurrent upstream Open-Meteo HTTP request, 200ms minimum interval between requests), `Retry-After` header parsing, and bounded exponential backoff on HTTP `429` and `500/502/503/504`.
- **Multi-Coordinate Batching (`open_meteo.py:720-874`):** `fetch_open_meteo_air_quality_batch()` batches multiple coordinates into comma-separated `latitude`/`longitude` parameters in a single Open-Meteo HTTP request.

### 2.7 AI Assistant Implementation (`app/services/gemini_assistant.py`)
- Server-side Python implementation using `from google import genai` and `from google.genai import types`.
- Builds a grounded telemetry prompt containing the live snapshot, 12 future forecast hours, predictive intelligence signals, and optional 7-day historical summary.
- Instructs Gemini (`gemini-2.5-flash`) to output a strict 5-section plain-text response (`1. CURRENT SITUATION`, `2. WHEN CONDITIONS IMPROVE OR WORSEN`, `3. WHO SHOULD BE CAREFUL`, `4. PRACTICAL ACTIONS RIGHT NOW`, `5. DATA CONFIDENCE & LIMITATIONS`).
- Automatically falls back to `_build_deterministic_fallback()` if `GEMINI_API_KEY` is absent or if the Gemini API errors.

### 2.8 Predictive Intelligence Engine (`app/services/predictive_intelligence.py`, 1,126 lines)
- Purely deterministic statistical risk engine computing:
  - `overall_environmental_risk` (0–100 score + band + primary driver),
  - `near_term_6h_outlook` and `trajectory_24h_outlook` (with 90% uncertainty band and hourly trajectory points),
  - `anomaly_detection` (robust MAD z-score & ratio vs. 7-day stored SQLite baseline + intra-forecast excursion check),
  - `exposure_vulnerabilities` across 4 groups (`General Public`, `Children & Older Adults`, `Asthma & Respiratory Conditions`, `Outdoor Workers & Athletes`),
  - `decision_recommendations` (best low-exposure window, peak risk window to avoid, protective actions), and
  - `confidence` metadata (0–100 score based on pollutant completeness, forecast coverage, and historical baseline depth).

### 2.9 User Interface Components & Deployment Architecture
- **Components (`src/components/`):** `DashboardClient.tsx`, `AirQualityMapSection.tsx`, `LeafletMapCanvas.tsx`, `PredictiveIntelligenceSection.tsx`, `HistoricalTrendsSection.tsx`, `AssistantPanel.tsx`.
- **Deployment (`README.md` & `docs/ARCHITECTURE.md`):** Frontend deployed on Vercel (`https://airwise-ai.vercel.app`); FastAPI backend deployed on Render (`https://airwise-ai.onrender.com`); configured via `AIRWISE_*` backend environment variables and `NEXT_PUBLIC_API_BASE_URL` on the frontend.

---

## 3. ATMOSYN Current Architecture (Phase 2 Assessment)

**[CONFIRMED FINDING]** Inspection of `C:\Projects\atmosyn-ai` reveals the following full-stack architecture.

```mermaid
flowchart TD
    subgraph Browser["Browser Client — Next.js 16 + Firebase Web SDK v12.5.0 (12.19.0)"]
        UI["DashboardClient.tsx<br/>AtmosynHomeHero | Map | Predictive | Historical | Domains | AssistantPanel"]
        Agent["Autonomous 6-Step Agent Coordinator<br/>frontend/src/lib/environmentalAgent.ts<br/>UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN"]
        Hybrid["Firebase AI Logic Hybrid Inference Engine<br/>frontend/src/lib/hybridAssistant.ts<br/>getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE })"]
        FB["Firebase Singleton & App Check<br/>frontend/src/lib/firebase.ts<br/>ReCaptchaEnterpriseProvider + getAI(app, { backend: new GoogleAIBackend() })"]
        Nano["On-Device: Chrome Built-in Gemini Nano<br/>model.initializeDeviceModel() / window.LanguageModel"]
        CloudAI["In-Cloud Fallback: Firebase AI Logic<br/>gemini-3.5-flash-lite (InferenceMode.ONLY_IN_CLOUD)"]
        LocalSynth["Deterministic 5-Section Synthesis Fallback<br/>buildDeterministicFallbackResponse()"]
        LocalStore[("localStorage<br/>atmosyn_recent_investigations_v1")]
    end

    subgraph Backend["FastAPI Backend — backend/app/"]
        Routes["/api/v1/routes.py<br/>locations | air-quality | history | history/compare | assistant (legacy)"]
        AQService["open_meteo.py + open_meteo_history.py<br/>SingleFlightTTLCache (300s / 900s)"]
        PredEngine["predictive_intelligence.py<br/>Deterministic Risk, Trajectory, MAD Anomaly & Exposure Engine"]
        HistStore["history_store.py<br/>get_history_store() Factory"]
        SQLite[("Local SQLite WAL<br/>data/atmosyn_history.db")]
        Turso[("Remote Turso / libSQL<br/>Hrana v2 /v2/pipeline HTTP API")]
    end

    subgraph Upstream["External Environmental Telemetry Providers"]
        CAMS["Open-Meteo Air Quality API<br/>(CAMS Global Forecast & Reanalysis)"]
        Geo["Open-Meteo Geocoding + OSM Nominatim"]
    end

    UI -->|"Objective / Quick Mission"| Agent
    Agent -->|"Tool Calls (1..5 REST Tools)"| Routes
    Agent -->|"Persist Recent Traces"| LocalStore
    Agent -->|"Grounded Context + Deterministic Findings"| Hybrid
    Hybrid --> FB
    Hybrid -->|"1. Try On-Device"| Nano
    Hybrid -->|"2. Cloud Fallback"| CloudAI
    Hybrid -->|"3. Offline/Quota Fallback"| LocalSynth
    Routes --> AQService
    Routes --> PredEngine
    Routes --> HistStore
    HistStore --> SQLite
    HistStore --> Turso
    AQService --> CAMS
    AQService --> Geo
```

### 3.1 Frontend Architecture (`C:\Projects\atmosyn-ai\frontend`)
- **Framework & Dependencies (`frontend/package.json`):** Next.js `16.0.7`, React `18.3.1`, `"firebase": "^12.5.0"` (resolved to `12.19.0` in `package-lock.json`), `leaflet@^1.9.4`, `lucide-react@^0.460.0`. Package name updated to `"atmosyn-frontend"`, `"version": "1.0.0"`.
- **Visual & Typography System (`src/app/layout.tsx`, `src/app/globals.css`, `tailwind.config.ts`):**
  - Loads Google Fonts `Inter` (`--font-inter`), `Manrope` (`--font-manrope`), and `JetBrains Mono` (`--font-jetbrains-mono`).
  - Implements ATMOSYN's Midnight Blue, Deep Atmospheric Navy, Teal, Soft Aqua, and Eco-Green design tokens (`--bg-primary: #101D2A`, `--bg-deep-navy: #0B1622`, `--bg-surface-1: #152535`, `--bg-surface-2: #1A2D40`, `--bg-elevated: #21384D`, `--accent-primary: #12B8A6`, `--accent-aqua: #56D6C5`, `--accent-eco: #8BCB88`, `--border-subtle: #284257`).
- **7-Section Platform Shell (`src/components/DashboardClient.tsx`, 2,004 lines):**
  1. `#section-home` — `AtmosynHomeHero.tsx` (330 lines): Platform overview, 3 capability pillars, active telemetry quick-card, 4 one-click agent mission launchers, and persisted recent investigations feed.
  2. `#section-overview` — KPI metric cards (`US AQI`, `PM2.5`, `PM10`, `NO2`, `O3`, `SO2`, `CO`, `European AQI`), 6h/24h forecast strips, health advisory card, and interactive 24-hour trajectory SVG chart.
  3. `#section-map` — `AirQualityMapSection.tsx` + `LeafletMapCanvas.tsx`: Interactive CartoDB Dark Matter Leaflet map with AQI-colored markers across the 4 monitored cities and active search location.
  4. `#section-forecast` — `PredictiveIntelligenceSection.tsx` (626 lines): Deterministic environmental risk score (0–100), 6h/24h outlook, anomaly check, exposure matrix, and recommended action windows.
  5. `#section-trends` — `HistoricalTrendsSection.tsx` (1,732 lines): 7d/30d/90d/365d historical time-series, pollutant breakdown, anomaly detection, and 4-city benchmark comparison (`GET /api/v1/history/compare`).
  6. `#section-domains` — `EnvironmentalDomainsSection.tsx` (223 lines): 6-domain registry separating 4 `Operational` domains from 2 `Planned Architecture` domains, with interactive agent query launchers.
  7. `#section-assistant` & `#section-about` — `AssistantPanel.tsx` (1,092 lines) and `AtmosynProductGuide.tsx` (166 lines).

### 3.2 Backend Architecture & API Endpoints (`C:\Projects\atmosyn-ai\backend`)
- **Configuration (`backend/app/core/config.py`, 132 lines):** Uses `env_prefix="ATMOSYN_"`, `app_name="ATMOSYN API"`, `app_version="1.0.0"`, `history_db_path="data/atmosyn_history.db"`, and adds `turso_database_url` and `turso_auth_token` settings. Supports `AliasChoices("ATMOSYN_*", "AIRWISE_*")` on 11 legacy settings for backward compatibility.
- **API Endpoints (`backend/app/api/v1/routes.py`, 432 lines):** Retains the exact same 10 HTTP endpoint paths as AIRWISE (`/health`, `/api/v1/health`, `/api/v1/locations/presets`, `/api/v1/locations/search`, `/api/v1/locations/reverse`, `/api/v1/air-quality`, `/api/v1/history`, `/api/v1/history/compare`, `/api/v1/assistant/status`, `/api/v1/assistant/ask`).
- **History Store Factory:** Routes now invoke `get_history_store(settings)` (`routes.py:55`) instead of directly instantiating `SQLiteHistoryStore(settings.history_db_path)`.

### 3.3 Firebase AI Logic & Hybrid Inference Implementation (`frontend/src/lib/firebase.ts` & `frontend/src/lib/hybridAssistant.ts`)
- **Singleton & App Check (`src/lib/firebase.ts`, 284 lines):**
  - Reads `NEXT_PUBLIC_FIREBASE_*` environment variables (with support for `window.__ATMOSYN_FIREBASE_CONFIG__` test overrides).
  - Enforces strict initialization ordering (`getAtmosynFirebaseRuntime()`, lines 234–268):
    1. `initializeApp(config)` (or `getApp()`).
    2. On `localhost` / `127.0.0.1` only, sets `self.FIREBASE_APPCHECK_DEBUG_TOKEN` **before** calling `initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey), isTokenAutoRefreshEnabled: true })`.
    3. Calls `getAI(app, { backend: new GoogleAIBackend() })`.
- **Hybrid Model Configuration (`src/lib/hybridAssistant.ts`, 826 lines):**
  - Defines `FIVE_SECTION_RESPONSE_SCHEMA` using `Schema.object(...)` from `firebase/ai` (`lines 126-152`) requiring 5 string properties (`current_situation`, `when_conditions_change`, `who_should_be_careful`, `practical_actions_now`, `data_confidence_and_limitations`).
  - Creates the primary hybrid model via `getGenerativeModel(runtime.ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams: { model: cloudModelName, generationConfig: { temperature: 0.2, maxOutputTokens: 900, responseMimeType: "application/json", responseSchema: FIVE_SECTION_RESPONSE_SCHEMA } }, onDeviceParams: { createOptions: { temperature: 0.2, topK: 8, expectedInputs: [{ type: "text" }] }, promptOptions: { responseConstraint: FIVE_SECTION_RESPONSE_SCHEMA } } })` (`lines 688-712`).
  - Creates a secondary `cloudFallbackModel` via `getGenerativeModel(runtime.ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams: ... })` (`lines 715-728`) to handle cases where Chrome returns a stub error (`"On-device model is not available in Chromium"`) or where the prompt exceeds Gemini Nano's local context window (`"input is too large"`, `"quota"`).
  - Exposes `initializeGeminiNanoOnDeviceModel(onProgress)` (`lines 259-340`), which calls the official Firebase AI Logic `await model.initializeDeviceModel(progressCallback)` lifecycle method after a user click gesture.

### 3.4 Autonomous Environmental Agent & Orchestration Pipeline (`frontend/src/lib/environmentalAgent.ts`)
- **6-Step Pipeline (`runEnvironmentalAgentInvestigation`, lines 435–720):**
  1. `UNDERSTAND` — Parses the user's natural-language objective, resolves target city/coordinates, classifies objective category (`multi_city_comparison`, `historical_trend_analysis`, `predictive_risk_forecast`, `health_exposure_guidance`, or `current_conditions_assessment`), and scans for unsupported environmental domains via regex (`detectUnsupportedDomain`).
  2. `PLAN` — Selects the required backend tools (`live_air_quality_tool`, `predictive_risk_intelligence_tool`, `historical_baseline_tool`, `multi_city_live_comparison_tool`, `multi_city_historical_comparison_tool`).
  3. `GATHER` — Executes real HTTP calls against FastAPI (`/api/v1/air-quality`, `/api/v1/history`, `/api/v1/history/compare`) and records per-tool execution latency (ms), HTTP status (`ok`, `fallback`, `skipped`, `error`), and data summary in `AgentExecutedToolRecord[]`.
  4. `ANALYSE` — Computes deterministic grounded signals (`computeDeterministicFindings`, lines 318–421), including `deltaVs7dAvg = currentUsAqi - hist7dAvg`, `directionVs7dAvg` (`above_baseline`, `below_baseline`, `near_baseline`), `trajectory24hDirection`, `anomalyFlagged`, and multi-city best/worst rankings (`lowestRiskCity`, `highestRiskCity`).
  5. `REPORT` — Invokes `generateHybridEnvironmentalInsights()` (`hybridAssistant.ts`) with the combined live, predictive, historical, multi-city, and scope-boundary context.
  6. `EXPLAIN` — Packages the final `AssistantAnswerResponse` with a complete `AgentInvestigationTrace` (`traceId`, `totalDurationMs`, `steps`, `executedTools`, `deterministicFindings`, `unsupportedDomainNotice`, `inferenceSource`, `modelUsed`, `fallbackUsed`) and saves a summary to `localStorage` (`atmosyn_recent_investigations_v1`).

### 3.5 Database & Persistence Architecture (`backend/app/services/history_store.py`)
- **`HistoryStoreProtocol` (`lines 69-105`):** Formal Python `Protocol` defining `init_db()`, `upsert_records()`, `query_window()`, and `coverage_stats()`.
- **`SQLiteHistoryStore` (`lines 107-443`):** Local WAL-mode SQLite database at `data/atmosyn_history.db`.
- **`TursoHistoryStore` (`lines 446-858`):** Remote libSQL/Turso adapter communicating over HTTPS with Turso's Hrana v2 pipeline endpoint (`/v2/pipeline`), converting `libsql://` URLs to `https://`, batching upserts in chunks of 50 rows inside `BEGIN IMMEDIATE ... COMMIT`, and converting typed Hrana args (`text`, `float`, `integer`, `null`).
- **`get_history_store()` Factory (`lines 866-887`):** Automatically selects `TursoHistoryStore` when both `ATMOSYN_TURSO_DATABASE_URL` and `ATMOSYN_TURSO_AUTH_TOKEN` are populated, and defaults to `SQLiteHistoryStore` otherwise.

### 3.6 Security and Testing Architecture
- **Security:** Firebase App Check (`ReCaptchaEnterpriseProvider`) protects client-side Firebase AI Logic requests; FastAPI `SecurityHeadersMiddleware` sets `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: geolocation=(self)`, and `Cache-Control: no-store` on `/api/*`.
- **Automated Testing:**
  - Backend: 8 `pytest` suites in `backend/tests/` (`test_api.py`, `test_assistant.py`, `test_history.py`, `test_lifecycle_http.py`, `test_observability.py`, `test_predictive_intelligence.py`, `test_ReverseGeocoding.py`, `test_sqlite_reliability.py`).
  - Frontend: 3 Playwright E2E test suites in `frontend/e2e/` (`dashboard.spec.ts`, `intelligence-and-assistant.spec.ts`, `responsive.spec.ts`) driven by deterministic API + Firebase AI Logic / `window.LanguageModel` mocks in `frontend/e2e/fixtures/mockApi.ts`.

---

## 4. Component Inheritance Matrix (Phase 3 Comparison)

**[CONFIRMED FINDING]** Every major file and module across `C:\Projects\airwise-ai` and `C:\Projects\atmosyn-ai` has been compared line-by-line and classified into the five audit categories:

- **Category A — INHERITED UNCHANGED:** Original AIRWISE implementation retained substantially as it was (or with mechanical string search-and-replace `AIRWISE` → `ATMOSYN`).
- **Category B — INHERITED AND MODIFIED:** Original functionality substantially redesigned, extended, or diverged.
- **Category C — NEWLY DEVELOPED:** Functionality created specifically for ATMOSYN.
- **Category D — OBSOLETE INHERITED COMPONENT:** AIRWISE implementation or identity that is unused by ATMOSYN's primary architecture or should no longer exist in its current form.
- **Category E — SHARED CONCEPT, INDEPENDENT IMPLEMENTATION:** Similar capability implemented via an independent architecture in ATMOSYN.

### 4.1 Frontend Component Matrix

| Component / File Path in ATMOSYN | AIRWISE Counterpart | Category | Line Count (AIRWISE → ATMOSYN) | Evidence & Engineering Assessment |
| :--- | :--- | :---: | :---: | :--- |
| `frontend/src/lib/firebase.ts` | *(None)* | **C** | `0 → 284` | **Newly Developed.** Client-side Firebase singleton initializing `firebase/app`, `firebase/app-check` (`ReCaptchaEnterpriseProvider` + localhost `FIREBASE_APPCHECK_DEBUG_TOKEN`), and `firebase/ai` (`getAI` with `GoogleAIBackend`). |
| `frontend/src/lib/hybridAssistant.ts` | *(None on frontend; replaces server-side `gemini_assistant.py` in UI)* | **C / E** | `0 → 826` | **Newly Developed (and Independent Client Implementation of 5-Section Synthesis).** Implements Firebase AI Logic `getGenerativeModel` with `InferenceMode.PREFER_ON_DEVICE`, `InferenceMode.ONLY_IN_CLOUD` fallback, `model.initializeDeviceModel()`, `FIVE_SECTION_RESPONSE_SCHEMA`, and local deterministic fallback. |
| `frontend/src/lib/environmentalAgent.ts` | *(None)* | **C** | `0 → 721` | **Newly Developed.** Autonomous 6-step environmental investigation coordinator (`UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN`), 5-tool orchestration, deterministic 7-day baseline delta calculator, unsupported domain detector, and `localStorage` trace persistence. |
| `frontend/src/components/AtmosynHomeHero.tsx` | *(None)* | **C** | `0 → 330` | **Newly Developed.** Platform overview hero section (`#section-home`), capability pillars, live telemetry badge, one-click agent mission launchers, and persisted recent investigations feed. |
| `frontend/src/components/EnvironmentalDomainsSection.tsx` | *(None)* | **C** | `0 → 223` | **Newly Developed.** Extensible 6-domain registry (`#section-domains`) distinguishing 4 operational domains from 2 planned architectural domains with honest scope boundaries. |
| `frontend/src/components/AtmosynProductGuide.tsx` | *(None)* | **C** | `0 → 166` | **Newly Developed.** Platform methodology & architecture guide (`#section-about`) documenting CAMS telemetry, deterministic modeling, 6-step agent reasoning, and Firebase AI Logic hybrid inference. |
| `frontend/src/components/AtmosynLogo.tsx` | *(None)* | **C** | `0 → 96` | **Newly Developed.** Custom SVG orbital atmospheric-ring `'A'` emblem with dual-tone Teal (`#12B8A6`) and Eco-Green (`#8BCB88`) gradients. |
| `frontend/src/components/AssistantPanel.tsx` | `frontend/src/components/AssistantPanel.tsx` | **B** | `636 → 1092` | **Substantially Redesigned.** Replaced simple REST call (`askAirwiseAssistant`) with full Hybrid AI & Autonomous Agent console: Firebase AI Logic / Gemini Nano / App Check runtime badges, `Initialize Local Gemini Nano` download progress bar, live 6-step pipeline tracker, tool execution audit ledger, deterministic findings card, and unsupported domain boundary warning card. |
| `frontend/src/components/DashboardClient.tsx` | `frontend/src/components/DashboardClient.tsx` | **B** | `1895 → 2004` | **Inherited and Modified.** Retains core state hooks, 4 preset cities, KPI cards, and 24h trajectory SVG chart; modified to integrate new Midnight Blue/Teal theme, `AtmosynLogo`, `AtmosynHomeHero`, `EnvironmentalDomainsSection`, `AtmosynProductGuide`, and `externalObjectiveRequest` agent handoff. *(Note: Lacks AIRWISE's later `prov.stale_fallback` HTTP 200 warning check.)* |
| `frontend/src/types/dashboard.ts` | `frontend/src/types/dashboard.ts` | **B** | `637 → 751` | **Inherited and Extended.** Retains all AIRWISE telemetry/history/predictive interfaces unchanged; adds Phase 9 types (`HybridInferenceSourceLabel`, `AgentInvestigationTrace`, `AgentInvestigationStep`, `AgentExecutedToolRecord`, `AgentDeterministicFindings`, `UnsupportedDomainNotice`, `SavedInvestigationSummary`). |
| `frontend/src/app/layout.tsx`, `globals.css`, `tailwind.config.ts` | Same paths in AIRWISE | **B** | `169 → 188` (combined) | **Inherited and Modified.** Re-themed from AIRWISE Forest Charcoal (`#0B1415`) to ATMOSYN Midnight Blue (`#101D2A` / `#0B1622`), adds `Manrope` display font, and renames `.airwise-leaflet-container` to `.atmosyn-leaflet-container`. |
| `frontend/src/components/AirQualityMapSection.tsx` | `frontend/src/components/AirQualityMapSection.tsx` | **A** | `412 → 412` | **Inherited Unchanged (Palette Token Swap Only).** Identical component structure and 4-city summary strip; colors swapped to ATMOSYN palette except line 372 which still retains `bg-[#0B1415]/90` from AIRWISE. |
| `frontend/src/components/LeafletMapCanvas.tsx` | `frontend/src/components/LeafletMapCanvas.tsx` | **A** | `255 → 255` | **Inherited Unchanged (Class Rename Only).** Identical Leaflet CartoDB Dark Matter canvas; renames `.atmosyn-leaflet-container` and `atmosyn-custom-marker`, but lines 179–180 still retain inline AIRWISE hex colors `rgba(11,20,21,0.92)` and `#29423D`. |
| `frontend/src/components/PredictiveIntelligenceSection.tsx` | `frontend/src/components/PredictiveIntelligenceSection.tsx` | **A** | `626 → 626` | **Inherited Unchanged (Color/String Swap Only).** Identical 626-line UI rendering backend `predictive_intelligence`. Line 598 still references `"300s"` cache TTL vs AIRWISE's updated `"1800s"`. |
| `frontend/src/components/HistoricalTrendsSection.tsx` | `frontend/src/components/HistoricalTrendsSection.tsx` | **A** | `1732 → 1732` | **Inherited Unchanged (Color Swap Only).** Identical 1,732-line historical time-series, pollutant breakdown, anomaly list, and 4-city comparison UI. |
| `frontend/src/lib/api.ts` | `frontend/src/lib/api.ts` | **A / D** | `509 → 509` | **Inherited Unchanged (Dead Assistant Helpers).** Identical REST client. `fetchAssistantStatus` and `askAtmosynAssistant` (`lines 461-508`) are **never imported or called** by any ATMOSYN component (Category D dead code in `api.ts`). |
| `frontend/src/lib/demoFallback.ts` | `frontend/src/lib/demoFallback.ts` | **A** | `198 → 198` | **Inherited Unchanged.** Identical deterministic fallback generator for Lagos, Abuja, Port Harcourt, and Kano with `AIRWISE` replaced by `ATMOSYN` in provenance notes. |
| `frontend/e2e/fixtures/mockApi.ts` & `e2e/*.spec.ts` | Same paths in AIRWISE | **B** | `1027 → 1330` (combined) | **Inherited and Extended.** Adds Firebase App Check, `window.LanguageModel` Gemini Nano mock modes (`available`, `downloadable`, `unavailable`, `unsupported`), `firebasevertexai.googleapis.com` mock handler, and 6-step agent + unsupported domain E2E tests. *(Lacks AIRWISE's `e2e/stale-provenance.spec.ts` and has broken `#airwise-assistant-input` selector in `responsive.spec.ts:140`.)* |

### 4.2 Backend & Root Configuration Component Matrix

| Component / File Path in ATMOSYN | AIRWISE Counterpart | Category | Line Count (AIRWISE → ATMOSYN) | Evidence & Engineering Assessment |
| :--- | :--- | :---: | :---: | :--- |
| `backend/app/services/history_store.py` | `backend/app/services/history_store.py` | **B / C** | `401 → 887` | **Inherited & Extended with Newly Developed Turso Adapter.** Retains `SQLiteHistoryStore` (`lines 107-443`) intact; adds `HistoryStoreProtocol`, `TursoHistoryStore` (`lines 446-858`) using Turso Hrana v2 `/v2/pipeline` HTTP batch upserts, and `get_history_store()` factory (`lines 866-887`). |
| `backend/app/core/config.py` | `backend/app/core/config.py` | **B** | `80 → 132` | **Inherited and Modified.** Changes `env_prefix` to `ATMOSYN_`, default DB to `data/atmosyn_history.db`, adds Turso settings, and adds `AliasChoices("ATMOSYN_*", "AIRWISE_*")`. *(Missing AIRWISE's later Open-Meteo reliability settings `open_meteo_stale_max_age_seconds`, `open_meteo_min_request_interval_ms`, `open_meteo_max_retries`, `open_meteo_batch_warm_enabled`.)* |
| `backend/app/services/open_meteo.py` | `backend/app/services/open_meteo.py` | **A (Pre-Patch)** | `1261 → 774` | **Inherited Unchanged from Earlier AIRWISE Revision.** ATMOSYN has the pre-hardening 774-line version of `open_meteo.py` without `open_meteo_gate.py`, without stale cache fallback (`get_stale`), and without `fetch_open_meteo_air_quality_batch()`. |
| `backend/app/core/ttl_cache.py` | `backend/app/core/ttl_cache.py` | **A (Pre-Patch)** | `104 → 78` | **Inherited Unchanged from Earlier AIRWISE Revision.** Lacks `get_stale()` and `clear()` added in AIRWISE's reliability update. |
| `backend/app/services/open_meteo_history.py` | `backend/app/services/open_meteo_history.py` | **A (Pre-Patch)** | `771 → 724` | **Inherited Unchanged from Earlier AIRWISE Revision.** Uses `ThreadPoolExecutor(max_workers=4)` parallel fan-out for 4-city compare (`lines 690-699`), whereas AIRWISE later switched to sequential execution + batch live snapshot warming to prevent Open-Meteo HTTP 429s. |
| *(Missing in ATMOSYN)* | `backend/app/core/open_meteo_gate.py` | **Missing Upstream Patch** | `262 → 0` | Exists in AIRWISE (`C:\Projects\airwise-ai\backend\app\core\open_meteo_gate.py`), absent in ATMOSYN. |
| `backend/app/services/predictive_intelligence.py` | `backend/app/services/predictive_intelligence.py` | **A** | `1126 → 1126` | **Inherited Unchanged.** 100% identical mathematical and heuristic risk engine; only docstring/comment strings updated from `AIRWISE` to `ATMOSYN`. |
| `backend/app/services/demo_data.py` | `backend/app/services/demo_data.py` | **A** | `425 → 425` | **Inherited Unchanged.** Identical 4 Nigerian preset cities and deterministic sample curves; only strings updated from `AIRWISE` to `ATMOSYN`. |
| `backend/app/services/gemini_assistant.py` | `backend/app/services/gemini_assistant.py` | **D** | `539 → 542` | **Obsolete / Unintegrated in ATMOSYN Primary Flow.** Server-side `google-genai` assistant (`ask_atmosyn_assistant`, plus alias `ask_airwise_assistant = ask_atmosyn_assistant` on line 542). Never called by the ATMOSYN frontend, which runs Firebase AI Logic client-side instead. |
| `backend/app/core/logging_config.py` | `backend/app/core/logging_config.py` | **D / A** | `180 → 180` | **Inherited Unchanged with Obsolete AIRWISE Logger Identity.** Still configures `logging.getLogger("airwise")`, `ContextVar("airwise_request_id")`, and `_attach_airwise_filters()`. |
| `backend/app/main.py` & `backend/app/api/v1/routes.py` | Same paths in AIRWISE | **A** | `692 → 696` (combined) | **Inherited Substantially Unchanged.** Identical route structure and middleware; `routes.py` updated to call `get_history_store(settings)` and `ask_atmosyn_assistant`. |
| `backend/app/schemas/*.py` (5 files) | Same paths in AIRWISE | **A** | `484 → 484` (combined) | **Inherited Unchanged.** `air_quality.py`, `assistant.py`, `common.py`, `history.py`, and `predictive.py` have identical Pydantic v2 schemas. |
| `.firebaserc` & `firebase.json` | *(None)* | **C** | `0 → 9` | **Newly Developed.** `.firebaserc` binds project `atmosyn-31ec2`; `firebase.json` is currently an empty JSON object `{}`. |

---

## 5. Newly Developed Functionality in ATMOSYN (Phase 2 & 3 Deep Dive)

**[CONFIRMED FINDING]** The following eight modules represent net-new engineering created specifically for ATMOSYN:

### 5.1 Client-Side Firebase Runtime & App Check Singleton (`frontend/src/lib/firebase.ts`, 284 lines)
- Centralizes Firebase Web SDK v12 initialization (`initializeApp`, `getApps`, `getApp`) with runtime configuration discovery from `NEXT_PUBLIC_FIREBASE_*` environment variables or `window.__ATMOSYN_FIREBASE_CONFIG__`.
- Enforces App Check initialization order: on `localhost` / `127.0.0.1`, binds `self.FIREBASE_APPCHECK_DEBUG_TOKEN` strictly prior to calling `initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey), isTokenAutoRefreshEnabled: true })` (`lines 204-224`), and then initializes Firebase AI Logic via `getAI(app, { backend: new GoogleAIBackend() })` (`line 250`).
- Exports `inspectFirebaseConfig()` so the UI can display accurate runtime readiness badges without exposing any secret keys or tokens.

### 5.2 Firebase AI Logic Hybrid Inference Engine (`frontend/src/lib/hybridAssistant.ts`, 826 lines)
- Implements hybrid inference using `getGenerativeModel(runtime.ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams, onDeviceParams })` (`lines 688-712`).
- Uses `Schema.object` (`FIVE_SECTION_RESPONSE_SCHEMA`, `lines 126-152`) for both cloud `responseSchema` (`responseMimeType: "application/json"`) and on-device Chrome Prompt API `responseConstraint`.
- Implements official Firebase AI Logic on-device model preparation via `await model.initializeDeviceModel(progressCallback)` (`lines 259-340`), explicitly avoiding direct `window.LanguageModel.create()` bypasses while using passive `window.LanguageModel.availability()` checks (`probeOnDeviceModelAvailability`, `lines 203-252`) to populate UI badges.
- Captures genuine runtime provenance from `result.response.inferenceSource` (`ON_DEVICE` vs `IN_CLOUD`) and wall-clock latency (`Math.round(performance.now() - startMs)`).
- Implements resilient three-tier fallback:
  1. Primary: `hybridModel.generateContent(prompt)` (`InferenceMode.PREFER_ON_DEVICE`).
  2. Secondary: If Chromium reports `"On-device model is not available in Chromium"` or if Gemini Nano rejects the prompt size (`"input is too large"`, `"quota"`), automatically retries with `cloudFallbackModel.generateContent(prompt)` (`InferenceMode.ONLY_IN_CLOUD`, `lines 730-753`).
  3. Tertiary: If Firebase config is absent, offline, or cloud quota fails, synthesizes a grounded 5-section response deterministically (`buildDeterministicFallbackResponse`, `lines 370-505`) labeled `inferenceSource: "DETERMINISTIC_FALLBACK"`.

### 5.3 Autonomous 6-Step Environmental AI Agent (`frontend/src/lib/environmentalAgent.ts`, 721 lines)
- Transforms the assistant from a single-shot prompt wrapper into an autonomous multi-tool agent executing a 6-step workflow (`UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN`).
- **Dynamic Tool Registry & Execution:** Orchestrates up to 5 real backend data retrieval tools (`live_air_quality_tool`, `predictive_risk_intelligence_tool`, `historical_baseline_tool`, `multi_city_live_comparison_tool`, `multi_city_historical_comparison_tool`) with live callbacks (`onStepChange`, `onToolExecuted`) that animate the UI progress grid in real time.
- **Deterministic Quantitative Synthesis (`computeDeterministicFindings`, lines 318–421):** Before invoking the LLM, calculates exact mathematical deltas between live US AQI and the 7-day historical mean (`deltaVs7dAvg`, `directionVs7dAvg`), extracts 6h and 24h projected US AQI, flags statistical anomalies, and ranks multi-city risk comparisons.
- **Honest Scope Boundary Enforcement (`detectUnsupportedDomain`, lines 199–271):** Detects queries targeting 4 unsupported environmental domains (`weather_meteorology`, `climate_intelligence`, `water_soil_noise`, `indoor_sensor_telemetry`), attaches a structured `UnsupportedDomainNotice` to the investigation trace, and injects a mandatory `[MANDATORY SCOPE BOUNDARY INSTRUCTION]` block into the LLM prompt so the model never fabricates rainfall, wind, humidity, carbon emissions, water quality, or indoor sensor numbers.
- **Persistent Investigation Ledger (`lines 136-184`):** Saves the 6 most recent investigation traces into `localStorage` under `atmosyn_recent_investigations_v1`.

### 5.4 Platform Landing Hero (`frontend/src/components/AtmosynHomeHero.tsx`, 330 lines)
- Provides a platform overview (`#section-home`) presenting ATMOSYN's three architectural pillars (`Autonomous Environmental Agent`, `Hybrid AI Inference`, `Multi-Domain Intelligence`), live active-location telemetry summary, 4 one-click agent investigation triggers, and an interactive list of persisted recent agent investigations from `localStorage`.

### 5.5 Extensible Environmental Domain Registry (`frontend/src/components/EnvironmentalDomainsSection.tsx`, 223 lines)
- Establishes a 6-domain registry (`#section-domains`):
  - **4 Operational Domains:** `Air Quality Intelligence`, `Environmental Risk & Exposure`, `Historical Trends & Anomaly Intelligence`, and `Location-Based Comparative Insights`.
  - **2 Planned Architecture Domains:** `Weather & Atmospheric Conditions` and `Climate Intelligence`.
- Each domain card renders its operational status badge, data source provenance, active capabilities, and an action button that scrolls to and launches an agent investigation (including boundary-aware queries for planned domains).

### 5.6 Platform Architecture Guide (`frontend/src/components/AtmosynProductGuide.tsx`, 166 lines) & Custom Emblem (`frontend/src/components/AtmosynLogo.tsx`, 96 lines)
- `AtmosynProductGuide.tsx` documents the 4-stage platform methodology (`01. CAMS Global Telemetry`, `02. Deterministic Risk Modeling`, `03. 6-Step Autonomous Agent`, `04. Firebase AI Logic Hybrid Inference`) and honest scope boundaries in the UI.
- `AtmosynLogo.tsx` provides a custom SVG orbital atmospheric-ring `'A'` mark with live pulse beacon used across the header, hero, assistant workspace, and footer.

### 5.7 Remote Turso / libSQL Cloud Persistence (`backend/app/services/history_store.py`, lines 446–887)
- Adds `TursoHistoryStore` implementing `HistoryStoreProtocol` over Turso's HTTP Hrana v2 pipeline API (`/v2/pipeline`) using `httpx.Client`.
- Solves ephemeral filesystem loss on serverless/container hosts (such as Render free tier or Cloud Run) when `ATMOSYN_TURSO_DATABASE_URL` and `ATMOSYN_TURSO_AUTH_TOKEN` are configured, while seamlessly falling back to `SQLiteHistoryStore` (`data/atmosyn_history.db`) for zero-config local development.

---

## 6. Product Differentiation Assessment (Phase 6 Evaluation)

**[CONFIRMED FINDING]** We evaluated ATMOSYN against AIRWISE across all nine required product differentiation dimensions:

| # | Dimension | AIRWISE AI Baseline | ATMOSYN Evolution | Differentiation Verdict |
| :-: | :--- | :--- | :--- | :--- |
| **1** | **Product Purpose** | Single-domain Air Quality Monitoring & Forecast Dashboard with an attached server-side Gemini Q&A box. | Agent-First Environmental Intelligence Platform built around a 6-step autonomous investigation coordinator and client-side Firebase AI Logic hybrid inference. | **Genuinely Differentiated** in AI architecture and user workflow; shares underlying CAMS air-quality data foundation. |
| **2** | **Target User** | Citizens and commuters checking local AQI and short-term outdoor activity guidance in Nigerian cities. | Technical evaluators, environmental analysts, and public-health decision-makers needing auditable multi-tool investigations, runtime inference provenance (`ON_DEVICE` vs `IN_CLOUD`), and cross-city risk comparisons. | **Moderately Differentiated** (elevated transparency, audit traces, and domain boundaries, though preset cities remain the same 4 Nigerian cities). |
| **3** | **Scope of Environmental Intelligence** | Strictly Air Quality (`PM2.5`, `PM10`, `NO2`, `O3`, `SO2`, `CO`, `US AQI`, `European AQI`). | Operational telemetry remains strictly the same 8 air-quality metrics, but wrapped in an explicit 6-domain registry that detects and discloses unsupported domains rather than hallucinating. | **Architecturally Differentiated, Telemetry Unchanged** (no new live weather/climate APIs added yet, by design). |
| **4** | **Autonomous Agent Capabilities** | None. Clicking "Ask AIRWISE" sent a single POST request to `/api/v1/assistant/ask` using only already-loaded page state. | 6-step autonomous coordinator (`environmentalAgent.ts`) that classifies intent, plans tool selection, fetches missing backend data, computes deterministic deltas, and records a full `AgentInvestigationTrace`. | **Strongly Differentiated** (`environmentalAgent.ts` + `AssistantPanel.tsx`). |
| **5** | **Tool-Based Reasoning** | No client or server tool-calling registry; backend endpoint only read the payload posted by the browser (plus optional 7-day SQLite lookup). | Explicit 5-tool registry (`live_air_quality_tool`, `predictive_risk_intelligence_tool`, `historical_baseline_tool`, `multi_city_live_comparison_tool`, `multi_city_historical_comparison_tool`) with per-tool latency, status (`ok`/`fallback`/`skipped`/`error`), and UI audit ledger. | **Strongly Differentiated.** |
| **6** | **Multi-City Intelligence** | Multi-city comparison existed only as a chart widget inside `HistoricalTrendsSection.tsx` (`GET /api/v1/history/compare`). | The autonomous agent can autonomously invoke `multi_city_live_comparison_tool` and `multi_city_historical_comparison_tool` during natural-language investigations to rank cities by live AQI, risk score, and 7-day average. | **Substantially Extended** (agent can now reason across all 4 preset cities in a single investigation). |
| **7** | **Historical & Predictive Analysis** | Deterministic `predictive_intelligence.py` (1,126 lines) + `HistoricalTrendsSection.tsx` (1,732 lines) + local SQLite store. | Core predictive math and historical charts are **100% identical** to AIRWISE; ATMOSYN adds `TursoHistoryStore` cloud persistence and feeds deterministic 7-day baseline deltas (`currentUsAqi - hist7dAvg`) into the agent trace. | **Persistence & Agent Integration Extended; Core Analytics Unchanged.** |
| **8** | **Hybrid AI Capabilities** | None. 100% server-side Python `google-genai` call (`POST /api/v1/assistant/ask`). | Full client-side Firebase AI Logic Web SDK integration (`InferenceMode.PREFER_ON_DEVICE`, `model.initializeDeviceModel()`, `ReCaptchaEnterpriseProvider` App Check, `ON_DEVICE` / `IN_CLOUD` provenance + latency badges). | **Fundamentally Differentiated** (Core `#BuildHybridAI` achievement). |
| **9** | **Extensibility to Additional Domains** | Hardcoded single-purpose air quality dashboard with no concept of domain registries or scope boundaries. | Explicit 6-domain registry (`EnvironmentalDomainsSection.tsx`) and regex-driven scope boundary guardrails (`detectUnsupportedDomain` in `environmentalAgent.ts`). | **Genuinely Differentiated Foundation.** |

### 6.1 Where ATMOSYN Still Behaves Like a Renamed AIRWISE Application

**[CONFIRMED FINDING]** Despite the major additions above, honest engineering review shows four areas where ATMOSYN still behaves like a re-themed AIRWISE application:

1. **Identical Core Telemetry, Predictive Math, and Chart Sections:** The `#section-overview` KPI cards, `#section-map` (`AirQualityMapSection.tsx` + `LeafletMapCanvas.tsx`), `#section-forecast` (`PredictiveIntelligenceSection.tsx`), and `#section-trends` (`HistoricalTrendsSection.tsx`) are functionally and structurally identical to AIRWISE (with CSS hex colors swapped from Forest Charcoal `#0B1415` to Midnight Blue `#101D2A`).
2. **Hardcoded 4 Nigerian City Presets Across Platform & Agent:** Both backend (`PRESET_CITIES` in `backend/app/services/open_meteo.py:42-73`) and frontend (`NIGERIAN_CITY_COORDS` in `frontend/src/components/DashboardClient.tsx:100-105` and `PRESET_CITIES` in `frontend/src/lib/environmentalAgent.ts:39-44`) remain hardcoded to Lagos, Abuja, Port Harcourt, and Kano. Even multi-city agent investigations (`multi_city_live_comparison_tool`) only compare those 4 hardcoded cities.
3. **No Additional Live Environmental Telemetry Providers:** Only 4 domains in `EnvironmentalDomainsSection.tsx` are operational, and all 4 derive from the exact same single Open-Meteo CAMS Air Quality dataset used by AIRWISE. The 2 new domains (`Weather & Atmospheric Conditions` and `Climate Intelligence`) are architectural placeholders with honest scope refusal rather than live data integrations (even though Open-Meteo offers a free Weather Forecast API that could be wired without API keys).
4. **Backend FastAPI Service Is Almost Untouched (Except Turso):** Aside from `TursoHistoryStore` in `history_store.py` and `ATMOSYN_` config prefixes in `config.py`, the FastAPI backend is an earlier snapshot of the AIRWISE backend—still retaining `/api/v1/assistant/ask` (`gemini_assistant.py`) which the ATMOSYN frontend never calls, and still logging every request under the `airwise.*` logger namespace.

---

## 7. AIRWISE Identity and Dependency Findings (Phase 4 Audit)

**[CONFIRMED FINDING]** A repository-wide case-insensitive search for `airwise` across `C:\Projects\atmosyn-ai` identified **42 occurrences across 12 files**, plus **2 residual AIRWISE hex color occurrences** in map components. Every occurrence has been inspected and classified below.

### 7.1 Summary Classification Table of All `airwise` Occurrences in ATMOSYN

| File Path | Line(s) | Exact Code / Identifier | Count | Classification | Assessment & Action Required |
| :--- | :--- | :--- | :---: | :--- | :--- |
| `frontend/e2e/responsive.spec.ts` | `140` | `document.getElementById("airwise-assistant-input")` | **1** | **DEFECT (Broken Test Selector)** | `AssistantPanel.tsx:631` uses `id="atmosyn-assistant-input"`. Line 140 returns `null`, causing `assistantInputRight` to evaluate to `0` and silently bypassing mobile/tablet/desktop input overflow verification. **Must fix.** |
| `backend/app/core/logging_config.py` | `2`, `38`, `145`, `156`, `159`, `164`, `167`, `169`, `175`, `176`, `177` | `ContextVar("airwise_request_id")`, `_attach_airwise_filters`, `logging.getLogger("airwise")`, `_airwise_configured`, `logging.getLogger(f"airwise.{clean_name}")` | **11** | **OBSOLETE BRANDING / INTERNAL LOGGER IDENTITY** | Causes every backend JSON log record in ATMOSYN to emit `"logger": "airwise.main"`, `"logger": "airwise.services.open_meteo"`, etc. Should be migrated to `"atmosyn"` alongside test updates. |
| `backend/tests/test_lifecycle_http.py` | `26`, `168`, `180`, `205`, `242`, `247` | `ask_airwise_assistant`, `logger="airwise"` | **6** | **OBSOLETE TEST IDENTIFIER / LOGGER COUPLED** | Tests `caplog.at_level(logging.INFO, logger="airwise")` and monkeypatches legacy alias `ask_airwise_assistant`. Coupled to `logging_config.py` and `gemini_assistant.py:542`. |
| `backend/tests/test_observability.py` | `46`, `67`, `70`, `99`, `127`, `155`, `180` | `logger="airwise"`, `supplied = "req-airwise_2026.01"` | **7** | **OBSOLETE TEST LOGGER COUPLING** | Coupled to `logging.getLogger("airwise")` in `logging_config.py`. |
| `backend/tests/test_sqlite_reliability.py` | `135`, `160` | `logger="airwise"` | **2** | **OBSOLETE TEST LOGGER COUPLING** | Coupled to `logging.getLogger("airwise")` in `logging_config.py`. |
| `backend/app/core/config.py` | `35`, `40`, `47`, `52`, `59`, `68`, `82`, `92`, `99`, `106`, `113` | `validation_alias=AliasChoices("ATMOSYN_*", "AIRWISE_*")` | **11** | **LEGITIMATE TRANSITIONAL BACKWARD-COMPATIBILITY ALIAS** | Intentionally allows existing `.env` files with `AIRWISE_GEMINI_API_KEY`, `AIRWISE_CORS_ORIGINS`, etc. to continue working while preferring `ATMOSYN_*`. Tested explicitly by `test_assistant.py:444`. |
| `backend/app/services/gemini_assistant.py` | `542` | `ask_airwise_assistant = ask_atmosyn_assistant` | **1** | **TRANSITIONAL BACKWARD-COMPATIBILITY ALIAS (ON LEGACY SERVICE)** | Backward-compatibility alias for `test_lifecycle_http.py`. Note that `gemini_assistant.py` itself is only used by the legacy backend `/api/v1/assistant/ask` endpoint. |
| `backend/tests/test_assistant.py` | `444` | `monkeypatch.setenv("AIRWISE_GEMINI_API_KEY", "legacy-alias-key")` | **1** | **LEGITIMATE BACKWARD-COMPATIBILITY TEST** | Explicitly tests that `AliasChoices("ATMOSYN_GEMINI_API_KEY", "AIRWISE_GEMINI_API_KEY")` works when `ATMOSYN_GEMINI_API_KEY` is unset. |
| `backend/tests/test_api.py` | `1` | `"""Automated pytest suite for AIRWISE AI FastAPI endpoints...` | **1** | **OBSOLETE DOCSTRING** | Module docstring left over from AIRWISE. |
| `backend/tests/test_history.py` | `45` | `db_file = str(tmp_path / "test_airwise_history.db")` | **1** | **OBSOLETE TEST FIXTURE FILENAME** | Temporary pytest SQLite file name; cosmetic leftover from AIRWISE. |
| `frontend/e2e/dashboard.spec.ts` | `16`, `22` | `await expect(page.getByText(/AIRWISE/i)).toHaveCount(0);` | **2** (1 comment, 1 regex) | **LEGITIMATE NEGATIVE BRANDING ASSERTION** | Deliberate E2E regression guard ensuring no user-visible `AIRWISE` branding appears in the rendered DOM. **Keep.** |

### 7.2 Audit Across All Required Identity Surfaces

1. **Environment Variable Aliases (`backend/app/core/config.py`, `backend/.env.example`, `frontend/.env.example`):**
   - **[CONFIRMED FINDING]** `backend/.env.example` uses `ATMOSYN_*` variables (`ATMOSYN_GEMINI_API_KEY`, `ATMOSYN_TURSO_DATABASE_URL`, `ATMOSYN_TURSO_AUTH_TOKEN`, `ATMOSYN_HISTORY_DB_PATH=data/atmosyn_history.db`). `config.py` uses `env_prefix="ATMOSYN_"` with `AliasChoices("ATMOSYN_*", "AIRWISE_*")` as a deliberate fallback. `frontend/.env.example` uses `NEXT_PUBLIC_API_BASE_URL` and `NEXT_PUBLIC_FIREBASE_*` with zero `AIRWISE` references.
2. **Internal Logger Names (`backend/app/core/logging_config.py`):**
   - **[CONFIRMED FINDING]** Still hardcoded to `airwise` (`logging.getLogger("airwise")`, `ContextVar("airwise_request_id")`). This is obsolete branding that leaks into structured JSON server logs.
3. **Package and Application Identifiers (`frontend/package.json`, `backend/app/core/config.py`):**
   - **[CONFIRMED FINDING]** Cleanly migrated. `frontend/package.json` uses `"name": "atmosyn-frontend"`, `"version": "1.0.0"`. `backend/app/core/config.py` uses `app_name: str = "ATMOSYN API"`, `app_version: str = "1.0.0"`.
4. **Component Identifiers & DOM IDs (`frontend/src/components/*.tsx`):**
   - **[CONFIRMED FINDING]** All component IDs in `src/components/` use `atmosyn-*` (e.g., `id="atmosyn-assistant-input"` in `AssistantPanel.tsx:631`, `atmosyn-custom-marker` in `LeafletMapCanvas.tsx:167`). However, `frontend/e2e/responsive.spec.ts:140` was missed during the rename and still queries `#airwise-assistant-input`.
5. **CSS Selectors & Visual Tokens (`frontend/src/app/globals.css`, `LeafletMapCanvas.tsx`, `AirQualityMapSection.tsx`):**
   - **[CONFIRMED FINDING]** `globals.css:154` renames the Leaflet container selector to `.atmosyn-leaflet-container`. However, two residual AIRWISE forest-charcoal hex literals remain hardcoded in map components:
     - `frontend/src/components/LeafletMapCanvas.tsx:179-180`: `background:rgba(11,20,21,0.92); border:1px solid ${isSelected ? "#14B8A6" : "#29423D"};`
     - `frontend/src/components/AirQualityMapSection.tsx:372`: `bg-[#0B1415]/90`
6. **Database Naming (`backend/app/core/config.py`, `backend/data/`):**
   - **[CONFIRMED FINDING]** Default SQLite path is `data/atmosyn_history.db` (`config.py:72`, `.env.example:37`), and `backend/data/atmosyn_history.db` is the active database file on disk. Only `backend/tests/test_history.py:45` still names its temporary test file `test_airwise_history.db`.
7. **Firebase Configuration (`.firebaserc`, `firebase.json`, `frontend/src/lib/firebase.ts`):**
   - **[CONFIRMED FINDING]** `.firebaserc` points to Firebase project `"default": "atmosyn-31ec2"`. `firebase.ts` uses `window.__ATMOSYN_FIREBASE_CONFIG__` and `ATMOSYN` branding exclusively.

---

## 8. Hybrid AI Hackathon Compliance Assessment (Phase 5 Evaluation)

**[CONFIRMED FINDING]** We audited ATMOSYN's implementation against the technical and submission requirements of the `#BuildHybridAI 2026` hackathon.

### 8.1 Technical Implementation Verification Matrix

| Requirement | Implementation Status | Source File & Line Evidence | Technical Assessment |
| :--- | :---: | :--- | :--- |
| **Firebase AI Logic Imports** | **Verified (`firebase/ai`)** | `frontend/src/lib/firebase.ts:19`<br/>`frontend/src/lib/hybridAssistant.ts:13-22` | Imports `getAI`, `GoogleAIBackend`, `AI` from `"firebase/ai"` and `getGenerativeModel`, `InferenceMode`, `InferenceSource`, `Schema`, `AIError`, `GenerativeModel` from `"firebase/ai"` (`firebase@12.5.0` / `12.19.0`). |
| **Firebase AI Logic Runtime Calls** | **Verified** | `frontend/src/lib/firebase.ts:250`<br/>`frontend/src/lib/hybridAssistant.ts:688-751` | Initializes `const ai = getAI(app, { backend: new GoogleAIBackend() })` and executes `await hybridModel.generateContent(prompt)` during agent step 5 (`REPORT`). |
| **On-Device Inference Preference** | **Verified (`PREFER_ON_DEVICE`)** | `frontend/src/lib/hybridAssistant.ts:688-712` | Passes `mode: InferenceMode.PREFER_ON_DEVICE` to `getGenerativeModel()`, with `onDeviceParams: { createOptions: { temperature: 0.2, topK: 8, expectedInputs: [{ type: "text" }] }, promptOptions: { responseConstraint: FIVE_SECTION_RESPONSE_SCHEMA } }`. |
| **Cloud Inference Fallback** | **Verified (Dual-Layer)** | `frontend/src/lib/hybridAssistant.ts:690-701, 715-753` | 1) SDK-level fallback via `inCloudParams` (`gemini-3.5-flash-lite`) inside `PREFER_ON_DEVICE`.<br/>2) Explicit secondary `cloudFallbackModel` (`mode: InferenceMode.ONLY_IN_CLOUD`) catching Chromium unavailability or Nano token-limit errors (`lines 730-753`). |
| **Model Initialization Lifecycle** | **Verified (`initializeDeviceModel`)** | `frontend/src/lib/hybridAssistant.ts:259-340`<br/>`frontend/src/components/AssistantPanel.tsx:249-277` | Calls `await (model as GenerativeModelWithDeviceInit).initializeDeviceModel(progressCallback)` triggered by user click on `"Initialize Local Gemini Nano"` button in `AssistantPanel.tsx`, streaming download percentage to a progress bar. Never calls `window.LanguageModel.create()` directly. |
| **Inference-Source Reporting** | **Verified (`ON_DEVICE` / `IN_CLOUD`)** | `frontend/src/lib/hybridAssistant.ts:755-758, 789-803`<br/>`frontend/src/components/AssistantPanel.tsx:523-547` | Reads `result.response.inferenceSource` (`"ON_DEVICE"` or `"IN_CLOUD"`), measures wall-clock latency in ms (`inferenceLatencyMs`), and displays color-coded provenance badges in the Assistant workspace and trace ledger. |
| **App Check Configuration** | **Verified (`ReCaptchaEnterpriseProvider`)** | `frontend/src/lib/firebase.ts:204-224, 240-251` | Sets `self.FIREBASE_APPCHECK_DEBUG_TOKEN` on `localhost`/`127.0.0.1` strictly before calling `initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey), isTokenAutoRefreshEnabled: true })`, and initializes App Check before `getAI()`. |
| **Error Handling & Resilience** | **Verified (3-Tier)** | `frontend/src/lib/hybridAssistant.ts:730-824` | Gracefully handles `AIError`, missing Firebase env vars, Chrome Prompt API stub errors, on-device token quota errors, and network failures—falling back from `PREFER_ON_DEVICE` → `ONLY_IN_CLOUD` → deterministic 5-section synthesis without crashing the UI. |

### 8.2 Precision Analysis: What Genuinely Runs On-Device vs. Cloud vs. Simulated Tests

1. **In Automated Playwright E2E Tests (`frontend/e2e/fixtures/mockApi.ts:302-498`):**
   - **[CONFIRMED FINDING]** Automated tests do **not** run physical Gemini Nano weights or hit live Google Cloud Vertex/Developer endpoints. Instead, `mockApi.ts` injects a mock `window.LanguageModel` object via `page.addInitScript` (supporting `onDeviceMode: "unsupported" | "unavailable" | "available" | "downloadable"`) and intercepts `*firebasevertexai.googleapis.com/**` and `*firebaseappcheck.googleapis.com/**` via `page.route()`. This is sound engineering practice for deterministic CI testing, not a substitute for live hardware verification.
2. **In Real Browser Runtime (`frontend/src/lib/hybridAssistant.ts` & `environmentalAgent.ts`):**
   - **[CONFIRMED FINDING]** When running in a standard browser without Chrome's Prompt API enabled (or on mobile/Firefox/Safari/standard Chromium), Firebase AI Logic's `PREFER_ON_DEVICE` mode—or `hybridAssistant.ts`'s `cloudFallbackModel` catch block (`lines 730-753`)—executes inference in the cloud via Firebase AI Logic (`GoogleAIBackend` using `gemini-3.5-flash-lite`) and accurately reports `inferenceSource: "IN_CLOUD"`.
   - **[INFERENCE] Critical On-Device Context Window Constraint:** Even on a Desktop Chrome 139+ machine where Gemini Nano is physically installed and `availability()` returns `"available"`, `environmentalAgent.ts` constructs a large grounded prompt (`buildGroundedPrompt` in `hybridAssistant.ts:535-667`) containing system instructions, mode directives, live pollutants, 12 future forecast hours, deterministic predictive risk intelligence, 7-day historical baselines, and 4-city comparisons. In Chrome's built-in Gemini Nano implementation, prompts of this size + a 5-key JSON `responseConstraint` schema frequently exceed the local on-device context/token quota, throwing an `"input is too large"` or `"quota"` error. `hybridAssistant.ts:737` explicitly checks for `primaryMsg.includes("input is too large") || primaryMsg.includes("quota")` and falls back to `cloudFallbackModel` (`IN_CLOUD`).
   - **[RECOMMENDATION]** To maximize genuine physical `ON_DEVICE` execution on Nano-capable machines, `hybridAssistant.ts` should build a **compact on-device prompt variant** (passing the pre-computed `AgentDeterministicFindings` summary + current snapshot + 6h/24h averages rather than all 12 raw forecast rows and verbose multi-block text) when `onDeviceAvailability === "available"`.

### 8.3 Hackathon Submission Gaps

**[CONFIRMED FINDING]** Inspection of the repository root, Git metadata, and documentation reveals **six non-code submission gaps**:

| # | Submission Requirement | Current State in `C:\Projects\atmosyn-ai` | Evidence | Gap Severity |
| :-: | :--- | :--- | :--- | :---: |
| **1** | **Public GitHub Repository** | **Uncommitted local Git repo with no remote.** `git status` reports `No commits yet` on branch `main` with all 26 top-level paths untracked (`??`), and `git remote -v` is empty. | `git status --short --branch` & `git remote -v` | **CRITICAL (Blocker)** |
| **2** | **Open-Source Licence** | **Missing.** No `LICENSE` or `LICENSE.md` file exists anywhere in `C:\Projects\atmosyn-ai` (NOR in `C:\Projects\airwise-ai`). | Root directory inspection | **CRITICAL (Blocker)** |
| **3** | **Public Demonstration URL** | **Not documented / Not configured in repo.** Unlike AIRWISE's `README.md` (which lists live Vercel and Render URLs), ATMOSYN's `README.md` lists only `http://localhost:3000` and `http://127.0.0.1:8000`, and `firebase.json` is an empty `{}`. | `README.md:94-116`, `firebase.json:1` | **HIGH (Blocker unless hosted externally)** |
| **4** | **Demo Video** | **Not linked.** `README.md` contains no link to a YouTube/Loom/demo video walk-through. | `README.md` (`123` lines) | **HIGH (Submission Requirement)** |
| **5** | **Technical Architecture Description** | **`docs/ARCHITECTURE.md` is a 17-line stub.** While `README.md` is well-structured (123 lines), `docs/ARCHITECTURE.md` was reduced from AIRWISE's 84-line reference to a 17-line bullet list. | `docs/ARCHITECTURE.md:1-17` | **MEDIUM** |
| **6** | **Working Product Experience** | **Locally functional with rich fallbacks**, including 13 captured screenshots in `artifacts/screenshots/`, but requires live deployment + compact Nano prompt tuning for optimal judge testing. | `artifacts/screenshots/*.png` | **LOW / READY LOCALLY** |

---

## 9. Technical Debt and Deployment Risks (Phase 7 Audit)

**[CONFIRMED FINDING]** We identified ten categories of technical debt and operational risk in `C:\Projects\atmosyn-ai`:

### 9.1 Unnecessary Duplicated Code (~590 Lines)
- **Dual 5-Section Prompt & Deterministic Fallback Implementations:**
  - `frontend/src/lib/hybridAssistant.ts` (`lines 154-667`, ~510 lines) implements the 5-section prompt builder, response parser, and deterministic fallback in TypeScript for client-side Firebase AI Logic.
  - `backend/app/services/gemini_assistant.py` (`lines 1-542`, 542 lines) implements the exact same 5-section prompt builder, response parser, and deterministic fallback in Python for `POST /api/v1/assistant/ask`.
  - Meanwhile, `frontend/src/lib/api.ts:461-508` defines `fetchAssistantStatus()` and `askAtmosynAssistant()`, which are **never imported or called anywhere** in `frontend/src/`.

### 9.2 Missing Upstream Open-Meteo Reliability Protections (Regression Risk vs. AIRWISE)
- Because ATMOSYN branched from AIRWISE before AIRWISE's reliability hardening commit (`33818fd`), ATMOSYN is missing:
  1. `backend/app/core/open_meteo_gate.py` (process-wide 1-in-flight request gate, 200ms request pacing, `Retry-After` parsing, bounded exponential backoff on HTTP 429/5xx).
  2. `SingleFlightTTLCache.get_stale()` in `backend/app/core/ttl_cache.py` (serving last-known-good cached telemetry up to 6 hours old when Open-Meteo rate-limits or times out).
  3. `fetch_open_meteo_air_quality_batch()` in `backend/app/services/open_meteo.py` (fetching all 4 preset cities in a single comma-separated HTTP call instead of 4 separate HTTP calls).
  4. Longer cache TTLs in `backend/app/core/config.py` (ATMOSYN still uses `300s` live / `900s` history cache TTLs vs. AIRWISE's hardened `1800s` live / `3600s` history TTLs).

### 9.3 Parallel Multi-City Request Bursts in Agent & Backend
- **Frontend Agent Burst (`frontend/src/lib/environmentalAgent.ts:535-561`):** When `multi_city_live_comparison_tool` runs, it executes `await Promise.all(PRESET_CITIES.map((c) => fetchAirQuality({ lat: c.latitude, lon: c.longitude, city: c.city, country: c.country })))`, firing 4 simultaneous `/api/v1/air-quality` requests to FastAPI.
- **Backend History Compare Burst (`backend/app/services/open_meteo_history.py:690-699`):** When `GET /api/v1/history/compare` runs on a cold cache, it uses `ThreadPoolExecutor(max_workers=4)` to fire 4 concurrent historical backfill requests to Open-Meteo.
- When an ATMOSYN user runs a multi-city comparative agent mission on a cold backend cache, `environmentalAgent.ts` triggers **both** `multi_city_live_comparison_tool` (4 concurrent live calls) and `multi_city_historical_comparison_tool` (4 concurrent history calls) back-to-back—producing up to **8 concurrent upstream Open-Meteo requests** with no pacing gate, which frequently triggers Open-Meteo HTTP `429 Too Many Requests`.

### 9.4 Unfinished Refactoring & Broken E2E Test Assertion
- **Broken Selector (`frontend/e2e/responsive.spec.ts:140`):** Queries `document.getElementById("airwise-assistant-input")` instead of `"atmosyn-assistant-input"`, silently disabling overflow validation for the assistant input box across mobile (`375x812`), tablet (`768x1024`), and desktop (`1440x900`) viewports.
- **Residual AIRWISE Map Hex Colors:** `LeafletMapCanvas.tsx:179-180` (`rgba(11,20,21,0.92)` and `#29423D`) and `AirQualityMapSection.tsx:372` (`bg-[#0B1415]/90`) still use AIRWISE's forest-charcoal hex codes instead of ATMOSYN's `#0B1622` / `#284257`.

### 9.5 Inherited Configuration & Logger Namespace
- **`airwise` Logger Namespace (`backend/app/core/logging_config.py:38,156,176`):** Emits `"logger": "airwise.*"` on all structured backend logs and couples 15 log-capture assertions in `backend/tests/test_lifecycle_http.py`, `test_observability.py`, and `test_sqlite_reliability.py` to `logger="airwise"`.

### 9.6 Hybrid Inference Context-Size Limitation
- As detailed in Section 8.2, `buildGroundedPrompt()` (`frontend/src/lib/hybridAssistant.ts:535-667`) embeds verbose multi-block telemetry (current snapshot + 12 hourly forecast rows + deterministic predictive signals + 7-day historical summary + 4-city comparisons + system instructions + JSON schema constraint) into a single prompt. On Chrome Gemini Nano, large prompts frequently hit on-device context limits and fall back to `cloudFallbackModel` (`IN_CLOUD`).

### 9.7 Data Persistence & Blocking I/O Risks
- **Synchronous `httpx.Client` Inside `TursoHistoryStore` (`backend/app/services/history_store.py:553-587`):** `TursoHistoryStore._execute_pipeline()` creates a new synchronous `httpx.Client(timeout=self._timeout_seconds)` on every call. While FastAPI runs synchronous `def` route handlers (`get_air_quality`, `get_history`, `compare_cities_history`) in an AnyIO worker threadpool, `app/main.py:54` calls `history_store.init_db()` directly inside `async def lifespan(app: FastAPI)` on the main asyncio event loop thread, and creating a fresh TCP/TLS connection per pipeline call instead of reusing a persistent `httpx.Client` adds latency when Turso is enabled.

### 9.8 Missing Tests
- No unit or integration test suite exists for `TursoHistoryStore` (`backend/tests/test_history.py` and `test_sqlite_reliability.py` only test `SQLiteHistoryStore`).
- No backend test exists for Open-Meteo HTTP 429 pacing/stale-cache fallback (unlike AIRWISE's `backend/tests/test_open_meteo_reliability.py` and `frontend/e2e/stale-provenance.spec.ts`).
- `frontend/e2e/responsive.spec.ts:140` silently skips testing `#atmosyn-assistant-input`.

### 9.9 Deployment Blockers
- **Uncommitted Repository:** Zero commits and no remote in `C:\Projects\atmosyn-ai`.
- **Empty `firebase.json`:** `firebase.json` contains only `{}` (`1` line), so `firebase deploy` cannot deploy Firebase Hosting or App Hosting without configuration.
- **Render Free-Tier Ephemeral Disk:** If deployed to Render without `ATMOSYN_TURSO_DATABASE_URL` and `ATMOSYN_TURSO_AUTH_TOKEN` configured, `data/atmosyn_history.db` will reset on every container restart.

---

## 10. Prioritised Recommendations (Phase 8 Roadmap)

**[RECOMMENDATION]** We organize recommendations into four priority tiers (**P0** through **P3**):

### Priority P0 — Hackathon Submission & Test Correctness Blockers (Must Fix First)
1. **P0.1 — Fix Broken `#airwise-assistant-input` Selector in `frontend/e2e/responsive.spec.ts:140`:**
   - Update `document.getElementById("airwise-assistant-input")` to `document.getElementById("atmosyn-assistant-input")` and add an explicit assertion that `assistantInput` is non-null when the Assistant section is rendered.
2. **P0.2 — Add Open-Source `LICENSE` File & Expand `docs/ARCHITECTURE.md`:**
   - Add a standard permissive open-source license (`MIT` or `Apache-2.0`) at `C:\Projects\atmosyn-ai\LICENSE`.
   - Expand `docs/ARCHITECTURE.md` from its 17-line stub into a full technical reference covering the 6-step autonomous agent, Firebase AI Logic `PREFER_ON_DEVICE` / `ONLY_IN_CLOUD` architecture, App Check debug/production flow, and SQLite/Turso dual persistence.
3. **P0.3 — Add Compact On-Device Prompt Mode in `frontend/src/lib/hybridAssistant.ts`:**
   - When `probeOnDeviceModelAvailability()` reports `"available"`, build a compact telemetry context (`buildCompactOnDevicePrompt`) that passes the pre-computed `AgentDeterministicFindings`, current snapshot, and 6h/24h summary numbers (omitting the 12 verbose hourly forecast rows and redundant text blocks) so physical Chrome Gemini Nano calls remain well within local token limits and return `inferenceSource: "ON_DEVICE"` reliably during live judge demos.
4. **P0.4 — Initialize Git Commit History, Configure Public GitHub Remote, and Document Live Demo URL + Video in `README.md`:**
   - Stage and commit the ATMOSYN codebase (ensuring `.env` and `frontend/.env.local` remain untracked via `.gitignore`), push to a public GitHub repository, and add the live deployment URL and demo video link to `README.md`.

### Priority P1 — Upstream Reliability Alignment & Rate-Limit Protection
5. **P1.1 — Port AIRWISE's Open-Meteo Reliability Gate & Stale-Cache Fallback to ATMOSYN:**
   - Port `backend/app/core/open_meteo_gate.py` from AIRWISE (updating its logger call to ATMOSYN).
   - Port `SingleFlightTTLCache.get_stale()` in `backend/app/core/ttl_cache.py`, multi-coordinate batching (`fetch_open_meteo_air_quality_batch`) in `backend/app/services/open_meteo.py`, sequential history comparison in `backend/app/services/open_meteo_history.py`, and stale-fallback settings in `backend/app/core/config.py`.
   - Port `prov.stale_fallback === true` banner handling in `frontend/src/components/DashboardClient.tsx`.
6. **P1.2 — Pace Multi-City Live Tool Fan-Out in `frontend/src/lib/environmentalAgent.ts`:**
   - In `multi_city_live_comparison_tool` (`environmentalAgent.ts:535-561`), reuse the active city's already-fetched live snapshot if the active city is one of the 4 preset cities (reducing 4 calls to 3) and sequence or batch the remaining requests so the agent does not burst 8 simultaneous upstream requests when combined with `multi_city_historical_comparison_tool`.
7. **P1.3 — Reuse Persistent `httpx.Client` in `TursoHistoryStore`:**
   - Maintain a reusable `httpx.Client` instance on `TursoHistoryStore` (`backend/app/services/history_store.py:482-587`) rather than opening a fresh TLS connection per `/v2/pipeline` request, and add unit tests for `TursoHistoryStore` using `httpx.MockTransport`.

### Priority P2 — Identity Hygiene & Legacy Dead-Code Cleanup
8. **P2.1 — Migrate Internal Logger Hierarchy from `airwise` to `atmosyn`:**
   - In `backend/app/core/logging_config.py`, rename `ContextVar("airwise_request_id")` → `ContextVar("atmosyn_request_id")`, `logging.getLogger("airwise")` → `logging.getLogger("atmosyn")`, and `_attach_airwise_filters` → `_attach_atmosyn_filters`.
   - Update the `logger="airwise"` assertions in `backend/tests/test_lifecycle_http.py`, `test_observability.py`, and `test_sqlite_reliability.py`, plus the stale docstring in `test_api.py:1` and temp DB filename in `test_history.py:45`.
9. **P2.2 — Clean Up Residual AIRWISE Hex Literals in Map Components:**
   - Update `frontend/src/components/LeafletMapCanvas.tsx:179-180` from `rgba(11,20,21,0.92)` / `#29423D` to ATMOSYN's `rgba(11,22,34,0.92)` / `#284257`, and update `frontend/src/components/AirQualityMapSection.tsx:372` from `bg-[#0B1415]/90` to `bg-[#0B1622]/90`.
10. **P2.3 — Deprecate or Remove Unused Frontend `askAtmosynAssistant` / `fetchAssistantStatus` Helpers:**
    - Remove the dead `fetchAssistantStatus` and `askAtmosynAssistant` functions from `frontend/src/lib/api.ts:461-508` (or explicitly document `/api/v1/assistant/*` in `backend/app/api/v1/routes.py` as a legacy server-side REST compatibility endpoint).

### Priority P3 — Platform Differentiation & Domain Extensibility
11. **P3.1 — Activate Domain 5 (`Weather & Atmospheric Conditions`) Using Open-Meteo Weather Forecast API:**
    - Wire a real `weather_meteorology_tool` in `environmentalAgent.ts` backed by a new FastAPI `/api/v1/weather` route (or Open-Meteo's free `/v1/forecast` endpoint for temperature, relative humidity, wind speed/direction, and precipitation probability) to promote `Weather & Atmospheric Conditions` from `Planned Architecture` to `Operational` and further differentiate ATMOSYN's environmental telemetry from AIRWISE.

---

## 11. Proposed Implementation Sequence

**[RECOMMENDATION]** When approval is granted to begin implementation, changes should be executed in the following five gated phases:

```mermaid
flowchart LR
    PhaseA["Phase A<br/>Test Fix & Identity Hygiene<br/>(P0.1, P2.1, P2.2, P2.3)"] --> PhaseB["Phase B<br/>Open-Meteo Reliability &<br/>Turso Hardening<br/>(P1.1, P1.2, P1.3)"]
    PhaseB --> PhaseC["Phase C<br/>Hybrid AI On-Device<br/>Prompt Optimization<br/>(P0.3)"]
    PhaseC --> PhaseD["Phase D<br/>Full Regression Verification<br/>(pytest + tsc + next build + playwright)"]
    PhaseD --> PhaseE["Phase E<br/>Docs, LICENSE &<br/>Git Submission Packaging<br/>(P0.2, P0.4)"]
```

1. **Phase A — Test Fix & Identity Hygiene (P0.1, P2.1, P2.2, P2.3):**
   - Fix `#atmosyn-assistant-input` in `frontend/e2e/responsive.spec.ts:140`.
   - Migrate `logging_config.py` and backend test logger assertions from `"airwise"` to `"atmosyn"`.
   - Replace the two residual `#0B1415` / `#29423D` map colors in `LeafletMapCanvas.tsx` and `AirQualityMapSection.tsx`.
   - Remove unused `askAtmosynAssistant` / `fetchAssistantStatus` client functions from `frontend/src/lib/api.ts`.
2. **Phase B — Open-Meteo Reliability & Turso Persistence Hardening (P1.1, P1.2, P1.3):**
   - Port `open_meteo_gate.py`, `SingleFlightTTLCache.get_stale()`, batch live air-quality fetching, sequential history comparison, and stale provenance UI handling from AIRWISE into ATMOSYN.
   - Deduplicate active-city live fetch in `environmentalAgent.ts` (`multi_city_live_comparison_tool`).
   - Add persistent `httpx.Client` pooling and `MockTransport` unit tests for `TursoHistoryStore`.
3. **Phase C — Hybrid AI On-Device Prompt Optimization (P0.3):**
   - Add `buildCompactOnDevicePrompt()` in `frontend/src/lib/hybridAssistant.ts` when Gemini Nano is available on-device so multi-tool agent investigations stay within Chrome's local token quota.
4. **Phase D — Full Automated Regression Suite Execution:**
   - Run all backend `pytest` suites, frontend TypeScript/production build checks, and Playwright E2E suites across desktop, tablet, and mobile viewports.
5. **Phase E — Hackathon Documentation, Licence & Git Packaging (P0.2, P0.4):**
   - Add `LICENSE`, expand `docs/ARCHITECTURE.md`, update `README.md` with deployment/video links, and create the initial clean Git commit.

---

## 12. Files That May Require Modification

**[RECOMMENDATION]** If the recommendations in Section 10 are approved, only the following files in `C:\Projects\atmosyn-ai` would need modification or creation (and **zero** files in `C:\Projects\airwise-ai` will ever be touched):

### 12.1 Existing Files in `C:\Projects\atmosyn-ai` to Modify

| File Path | Planned Modification | Priority |
| :--- | :--- | :---: |
| `frontend/e2e/responsive.spec.ts` | Fix line 140 selector from `"airwise-assistant-input"` to `"atmosyn-assistant-input"` and assert non-null element presence. | **P0** |
| `frontend/src/lib/hybridAssistant.ts` | Add compact on-device prompt builder (`buildCompactOnDevicePrompt`) when local Gemini Nano is active to prevent token-quota cloud fallback on multi-tool agent traces. | **P0** |
| `docs/ARCHITECTURE.md` | Expand from 17-line stub to full architectural reference diagramming the 6-step agent, Firebase AI Logic Hybrid Inference flow, App Check, and SQLite/Turso persistence. | **P0** |
| `README.md` | Add Open-Source Licence section, public demo URL, and demo video link once deployed. | **P0** |
| `backend/app/core/ttl_cache.py` | Add `get_stale()` and `clear()` methods from AIRWISE reliability patch. | **P1** |
| `backend/app/core/config.py` | Add `open_meteo_stale_max_age_seconds`, `open_meteo_min_request_interval_ms`, `open_meteo_max_retries`, `open_meteo_batch_warm_enabled`, and increase default cache TTLs (`1800s` live / `3600s` history). | **P1** |
| `backend/app/services/open_meteo.py` | Integrate `open_meteo_gate.py`, stale cache fallback (`get_stale`), and multi-coordinate batching (`fetch_open_meteo_air_quality_batch`). | **P1** |
| `backend/app/services/open_meteo_history.py` | Integrate `open_meteo_gate.py`, sequential 4-city compare execution, and batch live snapshot warming. | **P1** |
| `backend/app/services/history_store.py` | Reuse a persistent `httpx.Client` in `TursoHistoryStore` with clean close support. | **P1** |
| `frontend/src/lib/environmentalAgent.ts` | Reuse active location's live snapshot inside `multi_city_live_comparison_tool` when active location matches a preset city to cut redundant requests. | **P1** |
| `frontend/src/components/DashboardClient.tsx` | Handle `prov.stale_fallback === true` on HTTP 200 responses from `/api/v1/air-quality` to display last-known-good cached provenance banner. | **P1** |
| `backend/app/core/logging_config.py` | Rename logger hierarchy and context variable from `"airwise"` / `"airwise_request_id"` to `"atmosyn"` / `"atmosyn_request_id"`. | **P2** |
| `backend/tests/test_lifecycle_http.py` | Update `logger="airwise"` → `logger="atmosyn"` and `ask_airwise_assistant` → `ask_atmosyn_assistant`. | **P2** |
| `backend/tests/test_observability.py` | Update `logger="airwise"` → `logger="atmosyn"` and request ID fixture string. | **P2** |
| `backend/tests/test_sqlite_reliability.py` | Update `logger="airwise"` → `logger="atmosyn"`. | **P2** |
| `backend/tests/test_api.py` & `test_history.py` | Update docstring (`AIRWISE AI` → `ATMOSYN`) in `test_api.py:1` and temp DB filename (`test_airwise_history.db` → `test_atmosyn_history.db`) in `test_history.py:45`. | **P2** |
| `frontend/src/components/LeafletMapCanvas.tsx` | Replace residual AIRWISE inline hex colors on lines 179–180 (`rgba(11,20,21,0.92)`, `#29423D`) with ATMOSYN tokens (`rgba(11,22,34,0.92)`, `#284257`). | **P2** |
| `frontend/src/components/AirQualityMapSection.tsx` | Replace residual `bg-[#0B1415]/90` on line 372 with `bg-[#0B1622]/90`. | **P2** |
| `frontend/src/lib/api.ts` | Remove unused `fetchAssistantStatus` and `askAtmosynAssistant` functions (`lines 461-508`). | **P2** |

### 12.2 New Files That Would Be Created in `C:\Projects\atmosyn-ai` (Upon Approval)

| File Path | Purpose | Priority |
| :--- | :--- | :---: |
| `LICENSE` | Permissive open-source license (`MIT`) required for hackathon compliance. | **P0** |
| `backend/app/core/open_meteo_gate.py` | Process-wide Open-Meteo concurrency semaphore, 200ms pacing gate, and bounded 429/5xx retry logic ported from AIRWISE. | **P1** |
| `backend/tests/test_open_meteo_reliability.py` | Automated pytest suite verifying stale cache fallback, single-request multi-city batching, and 429 retry backoff. | **P1** |
| `backend/tests/test_turso_history_store.py` | Unit tests for `TursoHistoryStore` Hrana v2 `/v2/pipeline` batch upserts, query window parsing, and factory selection. | **P1** |

---

## 13. Regression Tests Required Before and After Changes

**[RECOMMENDATION]** Before and after applying any approved modifications from Section 12, the following verification suite must pass with zero errors:

### 13.1 Baseline & Post-Change Command Suite

1. **Backend Unit & Integration Tests (`pytest`):**
   ```powershell
   cd C:\Projects\atmosyn-ai\backend
   .\.venv\Scripts\python.exe -m pytest -q
   ```
   - Must verify all existing 8 test files (`test_api.py`, `test_assistant.py`, `test_history.py`, `test_lifecycle_http.py`, `test_observability.py`, `test_predictive_intelligence.py`, `test_ReverseGeocoding.py`, `test_sqlite_reliability.py`) plus the new `test_open_meteo_reliability.py` and `test_turso_history_store.py`.

2. **Frontend TypeScript Static Typecheck & Production Build:**
   ```powershell
   cd C:\Projects\atmosyn-ai\frontend
   npx tsc --noEmit
   npm run build
   ```
   - Verifies strict TypeScript compilation across `firebase.ts`, `hybridAssistant.ts`, `environmentalAgent.ts`, and all React components.

3. **Frontend Playwright E2E Suite:**
   ```powershell
   cd C:\Projects\atmosyn-ai\frontend
   npx playwright test
   ```
   - Must pass all specs in `e2e/dashboard.spec.ts`, `e2e/intelligence-and-assistant.spec.ts`, and `e2e/responsive.spec.ts`.

### 13.2 New Regression Test Cases Required

1. **Assistant Input Viewport Containment (`frontend/e2e/responsive.spec.ts`):**
   - Assert `document.getElementById("atmosyn-assistant-input")` is non-null and its bounding box `right <= viewport.width + 1` across `375x812`, `768x1024`, and `1440x900`.
2. **On-Device Compact Prompt Token Budget (`frontend/e2e/intelligence-and-assistant.spec.ts`):**
   - Assert that when `onDeviceMode: "available"` is configured, a multi-city comparative agent investigation executes via local `window.LanguageModel` (`inferenceSource: "ON_DEVICE"`) without exceeding the prompt size threshold.
3. **Turso Hrana v2 Pipeline Protocol (`backend/tests/test_turso_history_store.py`):**
   - Mock `/v2/pipeline` HTTP responses to verify `TursoHistoryStore.init_db()`, 50-row chunked `upsert_records()`, `query_window()`, `coverage_stats()`, and `get_history_store()` factory selection.
4. **Open-Meteo Rate-Limit & Stale Provenance Resilience (`backend/tests/test_open_meteo_reliability.py`):**
   - Verify that when Open-Meteo returns HTTP `429`, `fetch_open_meteo_air_quality()` serves a cached snapshot with `provenance.stale_fallback == True` rather than failing or misleadingly serving synthetic demo numbers.
5. **Zero Residual `airwise` Logger or DOM Leak Check:**
   - Verify backend structured JSON logs emit `"logger": "atmosyn.*"` while `AliasChoices("ATMOSYN_*", "AIRWISE_*")` backward-compatibility test in `test_assistant.py:444` continues to pass.

