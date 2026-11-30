# ATMOSYN — Environmental Intelligence. Everywhere.

**Google #BuildHybridAI 2026 | Environmental Intelligence Platform**

ATMOSYN is an environmental intelligence platform for exploring air-quality conditions, forecasts, historical trends and regional comparisons across Lagos, Abuja, Nairobi and Accra. It combines a geospatial Next.js interface, a FastAPI data service, Open-Meteo Copernicus Atmosphere Monitoring Service (CAMS) Global data, and an autonomous six-stage investigation workflow using Firebase AI Logic.

The application is designed around Firebase AI Logic's `InferenceMode.PREFER_ON_DEVICE` configuration, with Gemini Nano on-device inference preferred when supported and Cloud Gemini as a fallback. **In the production and live tests completed for this release, actual prompt inference was verified as `IN_CLOUD`; physical Gemini Nano prompt execution has not yet been verified.** ATMOSYN reports the inference source returned by the SDK rather than assuming that a local model initialization means a prompt ran on-device.

---

## Live links

- **Live application:** https://atmosyn-ai.vercel.app
- **Demo video (YouTube):** https://youtu.be/FrhJuI8ukro
- **Source code:** https://github.com/Yemmmyc/atmosyn-ai
- **Backend API:** https://atmosyn-ai.onrender.com
- **Architecture:** [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)
- **Final delivery readiness:** [docs/ATMOSYN_FINAL_DELIVERY_READINESS.md](docs/ATMOSYN_FINAL_DELIVERY_READINESS.md)
- **UI redesign report:** [docs/ATMOSYN_UI_REDESIGN_REPORT.md](docs/ATMOSYN_UI_REDESIGN_REPORT.md)
- **STEP 5 inference fix report:** [docs/ATMOSYN_STEP5_FIX_REPORT.md](docs/ATMOSYN_STEP5_FIX_REPORT.md)
- **Submission readiness audit:** [docs/ATMOSYN_P1_SUBMISSION_READINESS.md](docs/ATMOSYN_P1_SUBMISSION_READINESS.md)

---

## The problem and our approach

Air-quality information can be difficult to interpret when current conditions, forecasts, historical context and regional comparisons are separated across different sources. ATMOSYN brings these views together and uses a structured AI workflow to explain the available environmental data, show its provenance and disclose model limitations.

ATMOSYN currently supports four African cities:

- Lagos, Nigeria
- Abuja, Nigeria
- Nairobi, Kenya
- Accra, Ghana

The environmental provider is Open-Meteo's CAMS Global model data. These are regional atmospheric model estimates, not readings from roadside or indoor physical sensor networks.

## Seven workspaces

ATMOSYN organizes its capabilities into seven workspaces:

1. **Global Intelligence** — A map-led view of the four supported cities, active-city air-quality summary, city switching and AI investigation launch points.
2. **AI Mission Control** — The autonomous agent console, showing investigation stages, executed backend tools, inference-source status, cancellation controls and the structured report.
3. **Environmental Signals** — Current pollutant signals for PM2.5, PM10, NO₂, O₃ and SO₂, with provenance and data-freshness context.
4. **Predictive Intelligence** — A 24-hour forecast view, elevated-risk periods, outdoor activity windows and trend indicators.
5. **Historical Intelligence** — Historical aggregations and trend comparisons for supported periods, with model-data caveats.
6. **City Intelligence** — Side-by-side city comparisons, pollutant summaries and a multi-city AI investigation workflow.
7. **Intelligence Reports** — Current-session dossiers and locally persisted investigation history. Full reports generated after the dossier-persistence update can be reopened from local history in the same browser.

### Screenshots

The repository includes approved screenshots under [`docs/screenshots/`](docs/screenshots/):

- [Global Intelligence](docs/screenshots/01-global-intelligence.png)
- [Environmental Signals](docs/screenshots/02-environmental-signals.png)
- [Predictive Intelligence](docs/screenshots/03-predictive-intelligence.png)
- [Historical Intelligence](docs/screenshots/04-historical-intelligence.png)
- [City Intelligence](docs/screenshots/05-city-intelligence.png)
- [AI Mission Control](docs/screenshots/06-ai-mission-control.png)
- [Intelligence Reports](docs/screenshots/07-intelligence-reports.png)
- [Mobile Global Intelligence (375px)](docs/screenshots/08-mobile-global-375.png)

---

## Autonomous six-stage investigation

The frontend agent in `frontend/src/lib/environmentalAgent.ts` coordinates each investigation through six stages:

1. **UNDERSTAND** — Interprets the user's objective and identifies the selected city or comparison scope.
2. **PLAN** — Selects the relevant bounded data-retrieval tools.
3. **GATHER** — Calls the FastAPI endpoints and records tool outcomes and timing.
4. **ANALYSE** — Computes deterministic comparisons and forecast context from retrieved data.
5. **REPORT** — Uses Firebase AI Logic to generate a structured explanation, with bounded execution time and cancellation handling.
6. **EXPLAIN** — Presents the report, tool trace, inference source and data limitations.

Reports use five sections:

- Verified Provider Data
- Forecast Data (Future Hours Only)
- AI Interpretation
- General Health Guidance (Non-Medical)
- Model Limitations Notice

The AI interpretation is grounded in the data gathered by the workflow. Health-related content is general environmental information, not medical advice.

## Firebase AI Logic and hybrid inference

ATMOSYN integrates the Firebase Web SDK's `firebase/ai` functionality and configures the model with `InferenceMode.PREFER_ON_DEVICE`.

- **Preferred mode:** On-device inference where the browser, device and model availability support it.
- **Fallback:** Cloud Gemini (`gemini-3.5-flash-lite`) when on-device inference is unavailable or cannot be used.
- **Local model preparation:** The interface provides an explicit control to initialize or prepare the local Gemini Nano model.
- **Inference reporting:** The application reads the inference source from the SDK response and displays `ON_DEVICE` or `IN_CLOUD`.
- **Timeout and cancellation:** The report-generation path uses bounded timeouts and supports user cancellation.

**Verification disclosure:** The release verification confirmed real Firebase AI Logic cloud inference (`IN_CLOUD`). The Gemini Nano initialization UI reported the local model as ready in testing, but subsequent prompt responses still reported `IN_CLOUD`. Therefore this README does not claim that on-device prompt inference has been demonstrated.

### Firebase App Check

The frontend supports Firebase App Check using `ReCaptchaEnterpriseProvider` when `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is configured. **The production deployment was observed with App Check unconfigured.** A valid reCAPTCHA Enterprise site key and the corresponding Firebase configuration are still required before production App Check can be considered configured or enforced. Do not put debug tokens in production.

---

## Data sources, interpretation and limitations

- **Provider:** Open-Meteo Air Quality API using Copernicus CAMS Global model data.
- **Geographic scope:** Four configured city locations in Nigeria, Kenya and Ghana.
- **Spatial resolution:** Approximately 0.4° (around 45 km) regional grid resolution.
- **Native temporal resolution:** Three-hourly model data, represented through hourly API timestamps/interpolation.
- **Interpretation:** Values represent atmospheric model estimates for a regional grid. They are not direct measurements from a local roadside, building or indoor air-quality sensor.
- **Forecasts:** Forecast values are presented as future model context and should not be treated as guaranteed outcomes.
- **Domain scope:** Operational functionality is focused on air-quality, risk/forecast, historical and spatial comparison. Other environmental domains shown as planned are not connected to live data providers.

---

## Technology stack

| Layer | Technologies |
|---|---|
| Frontend | Next.js 16, React 18, TypeScript, Tailwind CSS, Leaflet |
| AI | Firebase AI Logic, Firebase Web SDK, `InferenceMode.PREFER_ON_DEVICE`, Gemini Nano preference, Cloud Gemini fallback |
| Backend | Python 3.12, FastAPI, Uvicorn, Pydantic v2, HTTPX |
| Environmental data | Open-Meteo Air Quality API, Copernicus CAMS Global |
| Persistence | SQLite in WAL mode; optional Turso/libSQL adapter |
| Quality | pytest, TypeScript, Next.js production build, Playwright, axe-core |

---

## Repository structure

```text
atmosyn-ai/
├── backend/
│   ├── app/
│   ├── tests/
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   ├── e2e/
│   ├── package.json
│   └── .env.example
├── docs/
│   ├── screenshots/
│   ├── ARCHITECTURE.md
│   └── ATMOSYN_*.md
├── LICENSE
└── README.md
```

---

## Local setup (Windows PowerShell)

### Prerequisites

- Python 3.12
- Node.js and npm
- Git

### 1. Configure the backend

```powershell
cd C:\Projects\atmosyn-ai\backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
```

### 2. Configure the frontend

```powershell
cd C:\Projects\atmosyn-ai\frontend
npm.cmd install
Copy-Item .env.example .env.local
```

### 3. Configure environment variables

Set the values in the local environment files. Do not commit `.env` or `.env.local`, and do not paste credentials into public issue trackers or documentation.

**Frontend (`frontend/.env.local`)**

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_BASE_URL` | FastAPI base URL; local default `http://127.0.0.1:8000` |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | Firebase web app configuration |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | Firebase authentication domain |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | Firebase project identifier |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | Firebase web app identifier |
| `NEXT_PUBLIC_FIREBASE_CLOUD_GEMINI_MODEL` | Cloud fallback model; configured as `gemini-3.5-flash-lite` |
| `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` | reCAPTCHA Enterprise site key for App Check; required to configure App Check |
| `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` | Local development only; never use as a production setting |

**Backend (`backend/.env`)**

| Variable | Purpose |
|---|---|
| `ATMOSYN_ENVIRONMENT` | Runtime environment, such as `development` or `production` |
| `ATMOSYN_ALLOWED_ORIGINS` | Comma-separated frontend origins permitted by CORS |
| `ATMOSYN_OPEN_METEO_CACHE_TTL_SECONDS` | Live provider cache lifetime |
| `ATMOSYN_OPEN_METEO_STALE_MAX_AGE_SECONDS` | Maximum age allowed for stale-cache fallback |
| `ATMOSYN_OPEN_METEO_MIN_REQUEST_INTERVAL_MS` | Minimum pacing between provider requests |
| `ATMOSYN_OPEN_METEO_MAX_RETRIES` | Bounded retries for transient provider errors |
| `ATMOSYN_OPEN_METEO_BATCH_WARM_ENABLED` | Enables multi-city batch cache warming |
| `ATMOSYN_HISTORY_DB_PATH` | Local SQLite history database path |
| `ATMOSYN_TURSO_DATABASE_URL` | Optional Turso/libSQL database URL |
| `ATMOSYN_TURSO_AUTH_TOKEN` | Optional Turso authentication token; keep secret |
| `GEMINI_API_KEY` | Optional legacy backend assistant integration; frontend investigations use Firebase AI Logic |

Use the `.env.example` files as the authoritative source for the complete variable names and defaults in the current checkout.

### 4. Start the application

Open two PowerShell terminals.

**Terminal 1 — Backend**

```powershell
cd C:\Projects\atmosyn-ai\backend
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

**Terminal 2 — Frontend**

```powershell
cd C:\Projects\atmosyn-ai\frontend
npm.cmd run dev
```

Open:

- Frontend: http://localhost:3000
- Backend health endpoint: http://127.0.0.1:8000/api/v1/health

The backend's provider coordination and cache controls are process-local. Production should retain the documented single-worker deployment configuration so those controls are shared within one process.

---

## Testing

Run the backend tests:

```powershell
cd C:\Projects\atmosyn-ai\backend
.\.venv\Scripts\python.exe -m pytest -v
```

Run frontend type checking and production build:

```powershell
cd C:\Projects\atmosyn-ai\frontend
npx.cmd tsc --noEmit
npm.cmd run build
```

Run Playwright end-to-end tests:

```powershell
cd C:\Projects\atmosyn-ai\frontend
npx.cmd playwright test --workers=2
```

### Verified results

The following results were recorded during the November 30, 2026 release verification:

- **Backend regression suite:** 153/153 tests passed.
- **Frontend TypeScript check:** 0 errors.
- **Next.js production build:** succeeded.
- **Playwright suite:** 20/20 tests passed, with 0 axe-core violations in the recorded run.
- **Live investigation:** single-city and four-city workflows completed using real backend data and Firebase AI Logic cloud inference (`IN_CLOUD`).
- **Persisted report retrieval fix:** after the Intelligence Reports dossier persistence change, frontend type checking and production build passed, and the existing 20-test Playwright suite passed. Newly generated reports are stored in browser local storage for reopening; older summary-only history entries do not contain a full dossier.

These are recorded test results, not a guarantee that every environment or third-party service will behave identically.

---

## Known limitations and responsible-use notes

1. **Regional model estimates:** CAMS Global data is approximately 0.4° (~45 km) resolution with three-hourly native model resolution. It is not a substitute for local physical monitoring stations or indoor sensors.
2. **On-device inference:** The app is configured to prefer on-device inference, but physical Gemini Nano prompt execution has not been verified. Verified prompt runs returned `IN_CLOUD`.
3. **Production App Check:** App Check was observed as unconfigured in the production interface. Configure the reCAPTCHA Enterprise site key and verify Firebase App Check before describing production App Check as active.
4. **Historical persistence:** Local browser history is stored in `localStorage`. The backend supports SQLite and an optional Turso/libSQL adapter; the presence of a healthy API response alone does not establish that a particular deployment is using Turso.
5. **Coverage:** The configured live city set is Lagos, Abuja, Nairobi and Accra. Other environmental domains and additional cities require provider/data integration before they can be described as operational.
6. **Health information:** Guidance is general environmental information only and is not medical diagnosis or treatment advice.

---

## Licence

ATMOSYN is released under the MIT License. See [LICENSE](LICENSE).
