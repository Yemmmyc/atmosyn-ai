# ATMOSYN — Environmental Intelligence. Everywhere.

**Google `#BuildHybridAI 2026` Hackathon Submission**

ATMOSYN is a geospatial **Environmental Intelligence Platform** powered by an **Autonomous 6-Step Environmental AI Agent** and **Firebase AI Logic Hybrid Inference (`InferenceMode.PREFER_ON_DEVICE`)**. It unifies a hardened deterministic environmental backend (**FastAPI + Open-Meteo Copernicus CAMS Global + SQLite / Turso `libSQL`**) with a seven-workspace Next.js 16 geospatial interface and browser-side hybrid AI (**on-device Gemini Nano + Cloud Gemini fallback**) across four major African capitals: **Lagos (Nigeria)**, **Abuja (Nigeria)**, **Nairobi (Kenya)**, and **Accra (Ghana)**.

---

## Live Links *(Pending Public Deployment & Recording)*

- **Public Live Demo URL:** `[Pending — To be added upon Vercel + Render deployment]`
- **3-Minute YouTube Demonstration Video:** `[Pending — To be added after recording]`
- **Public GitHub Repository:** `[Pending — To be added after public push]`
- **Architecture Specification:** [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md)
- **Final Delivery Readiness Report:** [`docs/ATMOSYN_FINAL_DELIVERY_READINESS.md`](docs/ATMOSYN_FINAL_DELIVERY_READINESS.md)
- **UI/UX Redesign Report:** [`docs/ATMOSYN_UI_REDESIGN_REPORT.md`](docs/ATMOSYN_UI_REDESIGN_REPORT.md)
- **STEP 5 Inference Fix Report:** [`docs/ATMOSYN_STEP5_FIX_REPORT.md`](docs/ATMOSYN_STEP5_FIX_REPORT.md)
- **P1 Submission Readiness Audit:** [`docs/ATMOSYN_P1_SUBMISSION_READINESS.md`](docs/ATMOSYN_P1_SUBMISSION_READINESS.md)

---

## 1. Seven ATMOSYN Workspaces

ATMOSYN uses a sticky glassmorphic **Geospatial Command Bar** (brand identity, 4-city global selector, Live/Demo toggle, live API indicator, provenance bar, and URL-hash-synced workspace tabs) to organize seven distinct workspaces:

1. **Global Intelligence (`#workspace-global`):** Map-led 8/4 geospatial observatory with an interactive Leaflet map across Lagos, Abuja, Nairobi, and Accra, live active-city AQI readout, 4-city quick switcher, and one-click AI mission launchers.
2. **AI Mission Control (`#workspace-mission`):** Dedicated autonomous AI agent console showing the live 6-step workflow (`UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN`), Firebase AI Logic / Gemini Nano / App Check runtime status pills, explicit `Initialize Local Gemini Nano` control, active `Cancel Investigation` button, executed FastAPI tool ledger, deterministic findings, and the 5-section grounded report.
3. **Environmental Signals (`#workspace-signals`):** Provenance and cache-freshness telemetry strip, full-width 5-pollutant (`PM2.5`, `PM10`, `NO2`, `O3`, `SO2`) horizontal signal matrix with WHO guideline reference bars, and the 6-domain environmental registry (`4 Operational • 2 Planned`).
4. **Predictive Intelligence (`#workspace-predictive`):** Deterministic 24-hour Peak Forecast Risk, contiguous elevated-risk windows (`US AQI ≥ 101`), favorable outdoor activity windows, comparative activity planner, 6-metric OLS trend signals, and expandable `Default TTL: 300s` data-quality evidence.
5. **Historical Intelligence (`#workspace-historical`):** Timezone-aware 7-day, 14-day, and 30-day daily aggregations, 7-day hourly series, and 4-city historical trend comparisons backed by SQLite WAL or Turso (`libSQL`), explicitly distinguishing model-based estimates from physical roadside sensors.
6. **City Intelligence (`#workspace-cities`):** Side-by-side live US AQI ranking bar chart, 7d/14d/30d historical period mean benchmark, full multi-pollutant comparison matrix across Lagos, Abuja, Nairobi, and Accra, and a one-click **`Run 4-City AI Comparison →`** trigger that launches a genuine 5-tool autonomous investigation in AI Mission Control.
7. **Intelligence Reports (`#workspace-reports`):** Split-pane auditable dossier archive displaying real session investigations (full 5-section reports, provenance, and 4-city comparative tables) and persisted local history (`localStorage`), with an honest empty state and zero fabricated reports.

### Interface Screenshots
- **Final Delivery Screenshots (Local, Git-ignored under `artifacts/screenshots/final/`):** 10 verified live captures covering all 7 workspaces, a completed 4-city AI investigation, a single-city investigation, the 5-section report detail, and mobile `375×812` layout.
- **Tracked Redesign Reference Captures (`docs/screenshots/`):**
  - [`docs/screenshots/01-global-intelligence.png`](docs/screenshots/01-global-intelligence.png)
  - [`docs/screenshots/02-environmental-signals.png`](docs/screenshots/02-environmental-signals.png)
  - [`docs/screenshots/03-predictive-intelligence.png`](docs/screenshots/03-predictive-intelligence.png)
  - [`docs/screenshots/04-historical-intelligence.png`](docs/screenshots/04-historical-intelligence.png)
  - [`docs/screenshots/05-city-intelligence.png`](docs/screenshots/05-city-intelligence.png)
  - [`docs/screenshots/06-ai-mission-control.png`](docs/screenshots/06-ai-mission-control.png)
  - [`docs/screenshots/07-intelligence-reports.png`](docs/screenshots/07-intelligence-reports.png)
  - [`docs/screenshots/08-mobile-global-375.png`](docs/screenshots/08-mobile-global-375.png)

---

## 2. Autonomous 6-Step Agent & Strict 5-Section Contract

Every investigation in [`frontend/src/lib/environmentalAgent.ts`](frontend/src/lib/environmentalAgent.ts) executes six sequential, auditable steps:
1. **`STEP 1 — UNDERSTAND`:** Classifies the objective (`Ask ATMOSYN`, `Daily Activity Planner`, `Pollutant Education`, or `4-City Regional Comparison`), resolves spatial scope, and detects unconnected environmental domains (weather, climate, water, soil, noise, indoor sensors).
2. **`STEP 2 — PLAN`:** Selects bounded FastAPI verification tools (`3` tools for single-city analysis; `5` tools for 4-city comparison).
3. **`STEP 3 — GATHER`:** Sequentially calls verified FastAPI endpoints (`/api/v1/air-quality`, `/api/v1/air-quality/intelligence`, `/api/v1/air-quality/history`, `/api/v1/air-quality/history/compare`) and records HTTP status and latency (`ms`) per tool.
4. **`STEP 4 — ANALYSE`:** Deterministically computes `currentUsAqi - hist7dAvg`, 24-hour Peak Forecast Risk, and optimal outdoor windows before invoking any AI model.
5. **`STEP 5 — REPORT`:** Synthesizes the 5-section JSON report via **Firebase AI Logic (`InferenceMode.PREFER_ON_DEVICE`)** with bounded 25-second timeouts and full `AbortSignal` cancellation.
6. **`STEP 6 — EXPLAIN`:** Publishes the executed tool ledger, authentic `ON_DEVICE` vs `IN_CLOUD` badge, latency, missing-data disclosures, and CAMS Global spatial/temporal model boundaries.

Every completed report enforces five mandatory sections (`FIVE_SECTION_RESPONSE_SCHEMA`):
1. `verified_data_summary`
2. `forecast_context`
3. `ai_interpretation`
4. `general_health_guidance` *(general informational precautions only; never medical advice)*
5. `model_limitations_notice`

---

## 3. Firebase AI Logic Hybrid Inference & App Check

Implemented in [`frontend/src/lib/firebase.ts`](frontend/src/lib/firebase.ts) and [`frontend/src/lib/hybridAssistant.ts`](frontend/src/lib/hybridAssistant.ts) using the official **Firebase Web SDK (`firebase@12.19.0`, `firebase/ai`)**:

- **Natural `InferenceMode.PREFER_ON_DEVICE` Routing:** `getHybridGenerativeModel()` configures `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams, onDeviceParams })`. When Chrome reports Gemini Nano as `"available"`, inference runs on-device; when `"downloadable"`, `"downloading"`, `"unavailable"`, or `"unsupported"`, Firebase AI Logic routes directly to Cloud Gemini (`gemini-3.5-flash-lite`) without blocking `STEP 5` on a multi-gigabyte download.
- **Explicit Local Initialization (`model.initializeDeviceModel()`):** Local Gemini Nano download/preparation is triggered explicitly by the user via the **`Initialize Local Gemini Nano`** button (`initializeLocalGeminiNanoModel()`), streaming progress (`0%–100%`) without manual `window.LanguageModel.create()` calls.
- **Bounded Timeouts & Cancellation:** On-device and cloud inference calls each enforce a **25-second timeout** and honour `AbortSignal`. On-device timeouts fall back automatically to Cloud Gemini; explicit user cancellation (`Cancel Investigation`) stops immediately and never triggers cloud fallback.
- **Authentic `inferenceSource` Reporting:** Reads `result.response.inferenceSource` directly from the SDK response (`ON_DEVICE` vs `IN_CLOUD`) alongside wall-clock latency (`ms`).
- **Firebase App Check (`ReCaptchaEnterpriseProvider`):** Initialized strictly before `getAI(app, { backend: new GoogleAIBackend() })` when `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is configured, with localhost-only `self.FIREBASE_APPCHECK_DEBUG_TOKEN` support in local development. Never uses fake placeholder site keys or `CustomProvider` mock tokens.

> **Hardware Verification Disclosure:** Automated Playwright E2E tests execute the real `firebase/ai` v12.19.0 SDK against a simulated `window.LanguageModel` and mocked cloud endpoints, and live local tests confirm real Cloud Gemini (`IN_CLOUD`) execution. **Physical on-device Gemini Nano execution on Desktop Chrome 139+ hardware has not yet been verified on physical test hardware.**

---

## 4. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | Next.js `16.4.6` (App Router, webpack), React `18.3.1`, TypeScript `5.6.2`, Tailwind CSS `3.4.13`, `Space Grotesk` / `Inter` / `JetBrains Mono`, Leaflet `1.9.4` |
| **Hybrid AI & Security** | Firebase Web SDK (`firebase@12.19.0`), Firebase AI Logic (`firebase/ai`, `GoogleAIBackend`, `InferenceMode.PREFER_ON_DEVICE`), Firebase App Check (`ReCaptchaEnterpriseProvider`), Gemini Nano + Cloud Gemini (`gemini-3.5-flash-lite`) |
| **Backend** | Python `3.12`, FastAPI, Uvicorn, Pydantic v2, `pydantic-settings`, `httpx`, `SingleFlightTTLCache`, process-wide Open-Meteo concurrency gate (`open_meteo_gate.py`) |
| **Data & Persistence** | Open-Meteo Air Quality API (Copernicus CAMS Global), stdlib `sqlite3` (WAL mode), optional Turso / `libSQL` Hrana v2 HTTP pipeline |
| **Testing & QA** | `pytest` (`153` backend tests), Playwright (`@playwright/test`, `20` E2E + responsive tests), `@axe-core/playwright` (WCAG 2.1 A/AA) |

---

## 5. Installation & Environment Configuration (Names Only — Never Commit Secrets)

### Setup (Windows PowerShell)
```powershell
# Backend
cd C:\Projects\atmosyn-ai\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env

# Frontend
cd C:\Projects\atmosyn-ai\frontend
npm.cmd install
Copy-Item .env.example .env.local
```

### Frontend Environment Variables (`frontend/.env.local`)
| Variable Name | Required | Purpose |
| :--- | :---: | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | Yes | FastAPI backend URL (local default: `http://127.0.0.1:8000`) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Yes | Firebase Web App public API key |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Yes | Firebase Auth domain (`<project-id>.firebaseapp.com`) |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Yes | Firebase project ID |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Yes | Firebase Web App ID |
| `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` | Recommended | Score-based Google Cloud reCAPTCHA Enterprise site key for App Check |
| `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` | Local Only | Localhost-only debug flag (`true` or registered UUID); **never set in production** |
| `NEXT_PUBLIC_FIREBASE_CLOUD_GEMINI_MODEL` | Optional | Cloud fallback model (default: `gemini-3.5-flash-lite`) |

### Backend Environment Variables (`backend/.env`)
| Variable Name | Default | Purpose |
| :--- | :--- | :--- |
| `ATMOSYN_ENVIRONMENT` | `development` | Runtime environment (`development` / `production`) |
| `ATMOSYN_ALLOWED_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` | Comma-separated allowed CORS origins |
| `ATMOSYN_OPEN_METEO_CACHE_TTL_SECONDS` | `300` | Live Open-Meteo in-memory cache TTL (seconds) |
| `ATMOSYN_OPEN_METEO_STALE_MAX_AGE_SECONDS` | `10800` | Maximum stale-cache fallback window (3 hours) |
| `ATMOSYN_OPEN_METEO_MIN_REQUEST_INTERVAL_MS` | `200` | Minimum pacing between outbound Open-Meteo requests |
| `ATMOSYN_OPEN_METEO_MAX_RETRIES` | `2` | Bounded retries for HTTP `429` and transient `5xx` |
| `ATMOSYN_OPEN_METEO_BATCH_WARM_ENABLED` | `true` | Single-request 4-city multi-coordinate batch warming |
| `ATMOSYN_HISTORY_DB_PATH` | `data/atmosyn_history.db` | Local SQLite WAL historical database (Git-ignored) |
| `ATMOSYN_TURSO_DATABASE_URL` | *(unset)* | Optional Turso (`libsql://` or `https://`) URL for persistent cloud storage |
| `ATMOSYN_TURSO_AUTH_TOKEN` | *(unset)* | Optional Turso auth token (paired with `ATMOSYN_TURSO_DATABASE_URL`) |
| `GEMINI_API_KEY` | *(unset)* | Optional legacy server-side `/api/v1/assistant/ask` key (unused by client Firebase AI Logic) |

---

## 6. Local Startup Instructions (Windows PowerShell)

```powershell
# 1. Start FastAPI Backend (Single Worker — Port 8000)
cd C:\Projects\atmosyn-ai\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000

# 2. Start Next.js Frontend (Port 3000)
cd C:\Projects\atmosyn-ai\frontend
npm.cmd run dev
```
- Frontend UI: `http://localhost:3000`
- Backend Health Check: `http://127.0.0.1:8000/api/v1/health`

> **Single-Worker Requirement:** `_UPSTREAM_LOCK`, `_BATCH_COORDINATION_LOCK`, and `SingleFlightTTLCache` instances are process-local in-memory primitives. Production deployments must run a single Uvicorn worker (`--workers 1`) to enforce `max_active == 1` outbound Open-Meteo concurrency and shared caching.

---

## 7. Testing Instructions & Latest Verified Results

```powershell
# 1. Backend pytest regression suite
cd C:\Projects\atmosyn-ai\backend
.\.venv\Scripts\python.exe -m pytest -v

# 2. Frontend TypeScript check & production build
cd C:\Projects\atmosyn-ai\frontend
npx.cmd tsc --noEmit
npm.cmd run build

# 3. Frontend Playwright E2E + Hybrid AI + Responsive + WCAG 2.1 A/AA suite
npx.cmd playwright test --workers=2
```

### Latest Verified Command Results (November 30, 2026)
- **Backend `pytest` Suite:** **`153 / 153 passed`** (`0` failures, `89.61s`).
- **Frontend TypeScript (`tsc --noEmit`):** **`0` errors**.
- **Frontend Production Build (`next build --webpack`):** **Succeeded** (`Next.js 16.4.6`, `3/3` static routes prerendered).
- **Playwright Full E2E + Responsive + WCAG 2.1 A/AA Suite:** **`20 / 20 passed`** (`2.8m`, `0` failures, `0` axe-core violations across Global Intelligence, Environmental Signals, AI Mission Control, City Intelligence, and Mobile `375×812`).
- **Live End-to-End Verification (`http://localhost:3000` + `http://127.0.0.1:8000`):** Verified genuine 4-city AI investigation (`5/5` tools succeeded, `Total Pipeline: 5651 ms`, authentic `IN_CLOUD` badge, `3727 ms` inference latency) and single-city investigation (`3/3` tools, `IN_CLOUD`, `2901 ms`), with `0` console/page errors.

---

## 8. Known Limitations

1. **Atmospheric Model Resolution:** Open-Meteo CAMS Global outputs represent ~0.4° (~45 km) regional grid cells (3-hourly native resolution interpolated to 1-hourly timestamps), not physical roadside or indoor sensors.
2. **Physical Gemini Nano Hardware Verification:** Physical on-device Gemini Nano execution on Desktop Chrome 139+ has not yet been verified on physical test hardware.
3. **App Check Production Site Key:** `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` must be configured before enabling Firebase App Check enforcement in production.
4. **Canonical City & Domain Scope:** Live telemetry covers Lagos, Abuja, Nairobi, and Accra across 4 operational air-quality/risk/historical/spatial domains. Weather meteorology and long-term climate intelligence are planned modules with no live provider connected.
5. **Non-Medical Scope:** Health guidance is general informational environmental advice only.

---

## 9. Licence

Licensed under the **MIT License**. See [`LICENSE`](LICENSE) for full terms.
