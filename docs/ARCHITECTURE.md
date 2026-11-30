# ATMOSYN — Architecture & Hybrid AI Specification

- **Product:** ATMOSYN (*Environmental Intelligence. Everywhere.*)
- **Competition:** Google `#BuildHybridAI 2026`
- **Repository Root:** `C:\Projects\atmosyn-ai`

---

## 1. High-Level System Architecture

ATMOSYN is a two-tier geospatial web platform combining a **Next.js 16 seven-workspace browser application** (executing the autonomous 6-step agent and **Firebase AI Logic Hybrid Inference**) with a **FastAPI environmental intelligence backend** (normalizing **Open-Meteo CAMS Global** telemetry, running deterministic predictive risk analytics, and persisting historical data in **SQLite** or **Turso `libSQL`**).

```mermaid
flowchart LR
    User["Browser User (Desktop / Mobile)"] --> Shell["Next.js 16 Geospatial Command Shell<br/>7 Distinct Workspaces"]
    Shell -->|"HTTP / REST"| API["FastAPI Backend<br/>(Single Uvicorn Worker --workers 1)"]
    Shell -->|"ReCaptchaEnterpriseProvider"| AppCheck["Firebase App Check"]
    Shell -->|"firebase/ai PREFER_ON_DEVICE (25s Timeout + AbortSignal)"| Hybrid{"Firebase AI Logic<br/>Routing"}
    Hybrid -->|"ON_DEVICE (When Chrome Nano Available)"| Nano["On-Device Gemini Nano"]
    Hybrid -->|"IN_CLOUD Fallback (Default When Downloadable/Unavailable)"| CloudGemini["Cloud Gemini<br/>(gemini-3.5-flash-lite)"]
    API --> Gate["Open-Meteo Concurrency Gate<br/>(1 In-Flight, 200ms Pacing, Retry-After)"]
    API --> Cache["SingleFlightTTLCache<br/>(300s Live TTL / 10,800s Stale)"]
    Gate --> CAMS["Open-Meteo Air Quality API<br/>(Copernicus CAMS Global)"]
    API --> Store{"HistoryStoreProtocol"}
    Store -->|"Local Dev"| SQLite["SQLite WAL<br/>(data/atmosyn_history.db)"]
    Store -->|"Optional Cloud"| Turso["Turso / libSQL<br/>(Hrana v2 HTTP Pipeline)"]
```

---

## 2. Frontend Architecture & Seven-Workspace Navigation (`frontend/`)

- **Framework & Design System:** Next.js `16.4.6` (App Router, webpack), React `18.3.1`, TypeScript `5.6.2`, Tailwind CSS `3.4.13`, `Space Grotesk` / `Inter` / `JetBrains Mono`, and Leaflet `1.9.4`. Deep-violet and arctic-cyan palette (`#171329`, `#211C39`, `#8057E8`, WCAG AA `#6D42D8`, `#35D9F2`, `#B7A3F5`, `#F3F1FA`, `#FFB547`).
- **Command Shell (`frontend/src/components/DashboardClient.tsx`):** Sticky glassmorphic top command bar with global 4-city selector (`lagos-ng`, `abuja-ng`, `nairobi-ke`, `accra-gh`), Live/Demo Mode toggle, API health indicator, provenance disclosure strip, and URL-hash-synced 7-workspace navigation:
  1. **Global Intelligence (`#workspace-global`, `GlobalIntelligenceWorkspace.tsx` + `LeafletMapCanvas.tsx`):** Map-led 8/4 split observatory with interactive 4-city Leaflet markers, live active-city readout rail, 4-city selector grid, and one-click AI mission handoffs.
  2. **AI Mission Control (`#workspace-mission`, `AssistantPanel.tsx`):** Autonomous 6-step agent console, Firebase AI Logic / Gemini Nano / App Check runtime pills, explicit `Initialize Local Gemini Nano` control, `Cancel Investigation` button, executed tool ledger, deterministic findings, and 5-section report renderer.
  3. **Environmental Signals (`#workspace-signals`, `EnvironmentalSignalsWorkspace.tsx` + `EnvironmentalDomainsSection.tsx`):** Provenance/freshness strip, 5-pollutant horizontal signal matrix with WHO reference bars, and 6-domain registry (`4 Operational • 2 Planned`).
  4. **Predictive Intelligence (`#workspace-predictive`, `PredictiveIntelligenceSection.tsx`):** 24h Peak Forecast Risk, contiguous elevated-risk windows, favorable outdoor activity windows, comparative activity planner, and 6-metric OLS trends.
  5. **Historical Intelligence (`#workspace-historical`, `HistoricalTrendsSection.tsx`):** 7d/14d/30d daily aggregations, 7d hourly series, and 4-city historical comparison charts with explicit model-based estimate disclosures.
  6. **City Intelligence (`#workspace-cities`, `CityIntelligenceWorkspace.tsx`):** Live US AQI ranking bar chart, 7d/14d/30d historical period mean benchmark, multi-pollutant comparison table, and **`Run 4-City AI Comparison →`** trigger into AI Mission Control.
  7. **Intelligence Reports (`#workspace-reports`, `IntelligenceReportsWorkspace.tsx`):** Split-pane auditable dossier archive displaying real completed session reports (including 4-city snapshot tables) and persisted local summaries (`localStorage`), with an honest empty state and zero fabricated reports.

---

## 3. Environmental Data Flow

1. **Sequential 4-City Grid & Active Focus:** `DashboardClient.tsx` fetches `/api/v1/air-quality` for the active city (with stale-response sequence guards on rapid city switching) and hydrates the 4-city grid sequentially so backend single-request batch warming populates the in-memory cache without concurrent bursts.
2. **Backend Normalization:** `open_meteo.py` validates payloads into Pydantic v2 schemas (`AirQualityResponse`), filters hourly forecasts to strictly future timestamps (`> observation_time`), and attaches `cache_hit`, `stale_fallback`, `fallback_reason`, `observation_time`, and `retrieval_time`.
3. **Demo Mode Isolation:** Explicit Demo Mode pauses all live API requests and clearly labels UI surfaces `DEMO DATA` until the user explicitly clicks `Switch to Live Model Data`.

---

## 4. Six-Step Autonomous Agent Orchestration (`frontend/src/lib/environmentalAgent.ts`)

```mermaid
sequenceDiagram
    participant User
    participant Agent as environmentalAgent.ts
    participant API as FastAPI Backend
    participant AI as Firebase AI Logic (hybridAssistant.ts)

    User->>Agent: Submit objective (or 1-click handoff from Global/City Intelligence)
    Note over Agent: STEP 1 — UNDERSTAND (mode, city scope, unconnected domain scan)
    Note over Agent: STEP 2 — PLAN (3 single-city or 5 multi-city verification tools)
    Note over Agent: STEP 3 — GATHER (Sequential execution)
    Agent->>API: Tool 1: GET /api/v1/air-quality (or reuse live state)
    Agent->>API: Tool 2: GET /api/v1/air-quality/intelligence
    Agent->>API: Tool 3: GET /api/v1/air-quality/history?days=7
    opt Multi-City Comparison Mode
        Agent->>API: Tool 4: Sequential 4-city live snapshots (batch-warmed)
        Agent->>API: Tool 5: GET /api/v1/air-quality/history/compare?days=7
    end
    Note over Agent: STEP 4 — ANALYSE (7d baseline delta + peak/favorable windows)
    Note over Agent: STEP 5 — REPORT (25s bounded timeout + AbortSignal)
    Agent->>AI: generateHybridEnvironmentalInsights(verifiedContext, signal)
    AI-->>Agent: 5-section JSON + result.response.inferenceSource + latencyMs
    Note over Agent: STEP 6 — EXPLAIN (tool ledger, provenance, domain boundaries)
    Agent-->>User: Render trace + 5-section report + archive in Intelligence Reports
```

---

## 5. Firebase AI Logic Lifecycle, STEP 5 Timeout & Cancellation (`frontend/src/lib/hybridAssistant.ts`)

- **SDK & Backend:** Uses `firebase@12.19.0` (`getAI`, `GoogleAIBackend`, `getGenerativeModel`, `InferenceMode`, `InferenceSource`, `Schema`, `AIError` from `firebase/ai`).
- **Non-Blocking `PREFER_ON_DEVICE` Execution:** `generateHybridEnvironmentalInsights()` checks passive read-only `checkLocalGeminiNanoAvailability()` and calls `model.generateContent()` directly without calling `model.initializeDeviceModel()`. When Chrome reports Gemini Nano as `"downloadable"` or `"downloading"`, `@firebase/ai`'s `ChromeAdapterImpl.isAvailable()` returns `false` and routes immediately to Cloud Gemini (`gemini-3.5-flash-lite`) rather than blocking `STEP 5` on a multi-gigabyte download.
- **Explicit Local Initialization:** `initializeLocalGeminiNanoModel()` remains bound to the explicit **`Initialize Local Gemini Nano`** button in `AssistantPanel.tsx`, calling `await model.initializeDeviceModel(onDownloadProgress)` only when requested by the user.
- **Bounded 25-Second Timeouts & `AbortSignal` (`raceWithTimeoutAndAbort`):**
  - On-device attempts (`DEFAULT_ON_DEVICE_TIMEOUT_MS = 25_000`) automatically fall back to `cloudFallbackModel` (`InferenceMode.ONLY_IN_CLOUD`) if they time out or hit local context/quota limits.
  - Cloud inference (`DEFAULT_CLOUD_TIMEOUT_MS = 25_000`) throws a structured `HybridAssistantError` (`code: "hybrid_inference_timeout"`) if it times out, clearing `isSubmitting` and rendering a visible error alert with zero false reports.
  - Explicit user cancellation (`Cancel Investigation` button) aborts `AbortController`, terminates immediately with `AbortError`, never initiates cloud fallback, and displays a clean non-error cancellation notice.
- **Authentic `ON_DEVICE` vs `IN_CLOUD` Reporting:** `normalizeInferenceSource(result.response.inferenceSource)` reads the SDK's `InferenceSource` directly (throwing if absent). Automated Playwright tests verify both `ON_DEVICE` (via simulated `window.LanguageModel`) and `IN_CLOUD` paths; physical Desktop Chrome 139+ Gemini Nano execution has not yet been verified on physical test hardware.
- **Firebase App Check (`frontend/src/lib/firebase.ts`):** Enforces `initializeApp()` → localhost-only `self.FIREBASE_APPCHECK_DEBUG_TOKEN` → `initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey), isTokenAutoRefreshEnabled: true })` → `getAI()`. When `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is unset locally, `initializeAppCheck()` is intentionally skipped rather than using fake keys; a real reCAPTCHA Enterprise site key is required before enabling App Check enforcement in production.

---

## 6. Backend APIs, Persistence & P0 Reliability Controls (`backend/`)

### REST Endpoints (`backend/app/api/v1/routes.py`)
- `GET /api/v1/health` — Service health and history store status
- `GET /api/v1/locations` — Canonical 4 African cities (`lagos-ng`, `abuja-ng`, `nairobi-ke`, `accra-gh`)
- `GET /api/v1/air-quality` — Live Open-Meteo CAMS Global telemetry + future 24h forecast
- `GET /api/v1/air-quality/intelligence` — Deterministic 24h Peak Forecast Risk, windows, activity planner, and OLS trends
- `GET /api/v1/air-quality/history` — 7d/14d/30d historical daily/hourly aggregations
- `GET /api/v1/air-quality/history/compare` — Sequential, fault-isolated 4-city historical comparison
- `GET /api/v1/dashboard` — Aggregated dashboard payload
- `GET /api/v1/assistant/status` & `POST /api/v1/assistant/ask` — Legacy server-side endpoints (unused by client-side Firebase AI Logic)

### Persistence (`backend/app/services/history_store.py`)
- `HistoryStoreProtocol` implemented by `SQLiteHistoryStore` (`data/atmosyn_history.db`, WAL mode) and `TursoHistoryStore` (Turso `libSQL` Hrana v2 `/v2/pipeline` HTTPS batch upserts). `get_history_store()` switches automatically to Turso when `ATMOSYN_TURSO_DATABASE_URL` and `ATMOSYN_TURSO_AUTH_TOKEN` are set.

### P0 Reliability Controls
- Process-wide concurrency gate (`backend/app/core/open_meteo_gate.py`): `max_active == 1`, `200ms` minimum pacing, `Retry-After` delta/HTTP-date parsing, and bounded exponential backoff (`max_retries = 2`, base `0.5s`, cap `4.0s`) on HTTP `429` and transient `5xx`.
- `SingleFlightTTLCache` (`backend/app/core/ttl_cache.py`): `300s` default live TTL, `1,200s` history TTL, and `10,800s` (3-hour) bounded stale-cache fallback with explicit `stale_fallback=True` provenance.
- Single-request 4-city batch warming under `_BATCH_COORDINATION_LOCK` with coordinate validation.
- **Single-Worker Deployment Requirement:** Production deployments must run `--workers 1` so process-local locks and caches remain globally shared.

---

## 7. Proposed Future Deployment Architecture *(Not Yet Deployed)*

ATMOSYN currently runs locally (`http://localhost:3000` + `http://127.0.0.1:8000`). Proposed zero-cost production topology:
- **Frontend (Proposed — Vercel Hobby):** Root `frontend/`, `NEXT_PUBLIC_API_BASE_URL` pointing to Render HTTPS backend, `NEXT_PUBLIC_FIREBASE_*`, `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` (no debug token in production).
- **Backend (Proposed — Render Free Tier):** Root `backend/`, start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`, health check `/api/v1/health`, `ATMOSYN_ENVIRONMENT=production`, `ATMOSYN_ALLOWED_ORIGINS` set to the Vercel origin, and optional Turso credentials.
