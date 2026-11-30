# ATMOSYN — Final Hackathon Delivery Readiness Report

- **Project:** ATMOSYN (*Environmental Intelligence. Everywhere.*)
- **Competition:** Google `#BuildHybridAI 2026`
- **Submission Deadline:** November 30, 2026, 11:00 PM WAT
- **Workspace Root:** `C:\Projects\atmosyn-ai`
- **Report Date:** November 30, 2026 (~03:00 AM WAT — ~20 hours before deadline)
- **Live Local Preview:** `http://localhost:3000` (Frontend) + `http://127.0.0.1:8000` (FastAPI Backend)
- **AIRWISE Boundary Check:** `git -C "C:\Projects\airwise-ai" status -sb` verified clean (`0` modifications).

---

## 1. Final Product Assessment

ATMOSYN has completed its full technical evolution from an AIRWISE-derived dashboard into a distinctive, submission-ready **Geospatial Environmental Intelligence Platform** powered by an **Autonomous 6-Step AI Agent** and **Firebase AI Logic Hybrid Inference (`InferenceMode.PREFER_ON_DEVICE`)**:

- **Distinctive Visual Identity & Information Architecture:** Deep nocturnal violet (`#171329`) and elevated indigo (`#211C39`) surfaces paired with Electric Violet (`#8057E8` / WCAG AA `#6D42D8`), Arctic Cyan (`#35D9F2`), Soft Lavender (`#B7A3F5`), Cloud White (`#F3F1FA`), and Signal Amber (`#FFB547`), organized into **7 distinct workspaces** (`Global Intelligence`, `AI Mission Control`, `Environmental Signals`, `Predictive Intelligence`, `Historical Intelligence`, `City Intelligence`, and `Intelligence Reports`) navigated from a sticky glassmorphic Geospatial Command Bar.
- **Reliable Autonomous Hybrid Agent:** All 6 stages (`UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN`), bounded FastAPI tools (`3` for single-city, `5` for 4-city regional comparison), 25-second bounded inference timeouts, `AbortSignal` user cancellation (`Cancel Investigation`), and natural `InferenceMode.PREFER_ON_DEVICE` routing (no longer blocking on downloadable Gemini Nano weights) are verified end-to-end.
- **Hardened Open-Meteo & Persistence Engine:** All P0 backend protections (`open_meteo_gate.py` 1-in-flight lock, 200ms pacing, `Retry-After` backoff, 4-city batch warming, 300s live TTL, 10,800s stale fallback, SQLite WAL + Turso `libSQL` Hrana v2 adapter) remain completely intact with `153/153` backend `pytest` tests passing.
- **Honest Verification Boundaries Maintained:**
  - Weather meteorology and long-term climate intelligence remain honestly labeled `PLANNED • NO LIVE PROVIDER CONNECTED` and trigger explicit scope boundary disclosures when queried.
  - Physical on-device Gemini Nano execution has **not** yet been verified on physical Desktop Chrome 139+ hardware (verified via real `firebase/ai` SDK + simulated `window.LanguageModel` in Playwright, and via live `IN_CLOUD` Cloud Gemini `gemini-3.5-flash-lite` on `localhost:3000`).

---

## 2. Readability & Presentation Changes (Part 1)

Targeted readability improvements were applied without altering backend calculations or reverting to AIRWISE styling:
1. **Elevated Secondary Text Contrast (`frontend/src/app/globals.css:18`):** Brightened `--text-secondary` from `#B9B2D6` to `#C7C1E3` for crisper body, table, and legend readability across all 7 dark-violet workspaces.
2. **Five-Section Report Typography & Colour Harmony (`frontend/src/components/AssistantPanel.tsx:1026-1078`):**
   - Removed legacy teal (`#12B8A6`) badge remnants and standardized section tags in ATMOSYN's Arctic Cyan (`#35D9F2`), Soft Lavender (`#B7A3F5`), Electric Violet (`#8057E8`), and Signal Amber (`#FFB547`).
   - Corrected the section 4 header label to `"4. General Health Guidance (Non-Medical)"` (removing the duplicate `"& 5. Model Limitations"` suffix).
   - Increased report card padding (`p-5`) and prose size (`text-sm sm:text-[15px]`) for effortless reading during live judging and video capture.
3. **Archived 4-City Comparative Table in Intelligence Reports (`frontend/src/components/IntelligenceReportsWorkspace.tsx:246-285`):** Added the verified 4-city comparative snapshot table to the Intelligence Reports dossier viewer whenever a multi-city investigation is inspected.
4. **React 18 StrictMode Cross-Workspace Mission Handoff Fix (`frontend/src/components/AssistantPanel.tsx:365-389`):** Fixed a live bug caught during Part 2 verification where clicking **`Run 4-City AI Comparison →`** from *City Intelligence* had its initial mount aborted by React 18 StrictMode cleanup without re-running on remount. Using `submitQuestionRef` and resetting `lastHandledExternalIdRef` on aborted cleanup guarantees reliable one-click mission handoffs from *Global Intelligence* and *City Intelligence*.

---

## 3. Genuine Four-City AI Investigation Verification Results (Part 2)

Executed live against `http://localhost:3000` + `http://127.0.0.1:8000` by clicking **`Run 4-City AI Comparison →`** inside the **City Intelligence** workspace:

| Requirement | Verified Status | Live Observed Evidence |
| :--- | :---: | :--- |
| **1. Genuine Autonomous Agent Invocation** | **Passed** | Button transitioned to `#workspace-mission` and executed `runAutonomousEnvironmentalInvestigation()` (not a static table). |
| **2. Live Data Retrieved for All 4 Cities** | **Passed** | `multi_city_live_comparison_tool` retrieved verified live Open-Meteo CAMS Global telemetry for **Lagos, Abuja, Nairobi, and Accra**. |
| **3. Historical 4-City Comparison Retrieved** | **Passed** | `multi_city_historical_comparison_tool` executed `GET /api/v1/air-quality/history/compare?days=7` (`200 OK`). |
| **4. All 5 Bounded Tools Executed** | **Passed** | Trace logged `EXECUTED FASTAPI VERIFICATION TOOLS (5)` — **`5/5 Verification Tools Succeeded`** (`Total Pipeline: 5651 ms`). |
| **5. Real Firebase AI Logic Call & Authentic `inferenceSource`** | **Passed** | Real call to Firebase AI Logic (`GoogleAIBackend`, `gemini-3.5-flash-lite`) completed in **`3727 ms`** and reported authentic **`IN_CLOUD`** badge (browser reported `Gemini Nano: Downloadable`). |
| **6. All 6 Investigation Stages Completed** | **Passed** | `STEP 1 — UNDERSTAND` (`4-City Regional Scope (Lagos, Abuja, Nairobi, Accra)`) through `STEP 6 — EXPLAIN` all completed cleanly. |
| **7. Five-Section Structured Report** | **Passed** | All 5 contract sections (`Verified Provider Data`, `Forecast Data`, `AI Interpretation`, `General Health Guidance`, `Model Limitations Notice`) rendered with all 4 cities compared using retrieved evidence. |
| **8. Failure Honesty & Zero Console Errors** | **Passed** | `0` console errors, `0` uncaught page errors; failure/timeout paths remain separately verified by Playwright E2E tests. |

---

## 4. Final Screenshot Inventory (`artifacts/screenshots/final/`) (Part 3)

All 10 genuine application screenshots were captured from the live running application at `http://localhost:3000` (consistent `1440×900` desktop viewport and `375×812` mobile viewport) with zero secrets, debug tokens, or fabricated data visible:

| # | Filename | Viewport | Contents Captured |
| :-: | :--- | :---: | :--- |
| **1** | `artifacts/screenshots/final/01-global-intelligence-desktop.png` | `1440×900` | Map-led Global Intelligence observatory with 4 African capital markers and contextual active-city rail |
| **2** | `artifacts/screenshots/final/02-environmental-signals.png` | `1440×900` | Provenance/freshness telemetry strip, 5-pollutant signal matrix with WHO reference bars, and 6-domain registry |
| **3** | `artifacts/screenshots/final/03-predictive-intelligence.png` | `1440×900` | 24-hour Peak Forecast Risk, risk/favorable windows, comparative activity planner, and OLS trends |
| **4** | `artifacts/screenshots/final/04-historical-intelligence.png` | `1440×900` | 7d/14d/30d historical trends with explicit model-based estimate disclosure |
| **5** | `artifacts/screenshots/final/05-city-intelligence.png` | `1440×900` | Live US AQI ranking across Lagos, Abuja, Nairobi, Accra + 7d historical mean benchmark + pollutant matrix |
| **6** | `artifacts/screenshots/final/06-four-city-ai-investigation.png` | `1440×900` (Full) | Completed live 4-city AI investigation (`5/5` tools succeeded, `IN_CLOUD`, 6-step trace, 5-section report, 4-city snapshot table) |
| **7** | `artifacts/screenshots/final/07-ai-mission-control-single-city.png` | `1440×900` | AI Mission Control workspace with completed live single-city Lagos investigation (`3/3` tools, `IN_CLOUD`) |
| **8** | `artifacts/screenshots/final/08-five-section-report-detail.png` | Element | Close-up of the formatted 5-section structured response contract |
| **9** | `artifacts/screenshots/final/09-intelligence-reports.png` | `1440×900` | Intelligence Reports split-pane dossier archive showing both live session investigations |
| **10** | `artifacts/screenshots/final/10-mobile-global-375x812.png` | `375×812` | Mobile responsive Global Intelligence layout (`0px` horizontal overflow) |

---

## 5. Three-Minute Demonstration Video Script & Recording Guide (Part 4)

> **Recording Disclosure:** This section provides the complete production script and recording plan. **No video has been recorded yet**; the actual screen recording must be captured by the user (e.g., via OBS Studio, Loom, or Windows Snipping Tool / Game Bar) at `1920×1080` or `1440×900` (`30fps`).

### Pre-Recording Checklist
1. Warm the backend (`GET /api/v1/health`) 30 seconds before recording so the first live fetch is instant.
2. Open the app in a clean Chrome profile (bookmarks bar hidden, browser zoom `100%`, DevTools closed) so no debug tokens or extensions appear.
3. Keep `artifacts/screenshots/final/` open in a secondary folder as backup visuals if live network latency spikes.

### Timed Script (`3:00` Maximum)

| Time | Scene & Transition | Cursor / On-Screen Actions | Exact Narration |
| :---: | :--- | :--- | :--- |
| **`0:00–0:20`** *(20s)* | **1. Introduction & Problem** *(Global Intelligence)* | Hold on `http://localhost:3000` (or live Vercel URL) showing the ATMOSYN header, logo, and Global Intelligence map. | *"Across rapidly urbanizing African capitals—Lagos, Abuja, Nairobi, and Accra—physical roadside air-quality sensors are scarce. People are left with either raw atmospheric numbers without context, or cloud-only chatbots that hallucinate readings. Meet **ATMOSYN**: Environmental Intelligence. Everywhere—an agent-first geospatial platform powered by Firebase AI Logic Hybrid Inference."* |
| **`0:20–0:45`** *(25s)* | **2. Global Intelligence Map & 4 Cities** | Hover over the 4 African capital markers on the Leaflet map; click **Abuja** or **Nairobi** in the right-hand 4-city grid, then switch back to **Lagos**. | *"ATMOSYN opens with a map-led Global Intelligence observatory across four monitored capitals. Every marker displays live Copernicus CAMS Global atmospheric model estimates, observation timestamps, and grid coordinates—while transparently disclosing that CAMS is a 45-kilometer regional grid, not a roadside sensor."* |
| **`0:45–1:10`** *(25s)* | **3. Environmental Signals** | Click **`Environmental Signals`** in the top command bar. Scroll slowly past the 4-card provenance strip, the 5-pollutant WHO reference bars, and briefly show the **6-Domain Registry** (`4 Operational • 2 Planned`). | *"In Environmental Signals, ATMOSYN normalizes five key pollutants—PM2.5, PM10, NO2, ozone, and SO2—against WHO guideline benchmarks, with explicit cache freshness and provenance. Notice our 6-domain registry: Weather and Long-Term Climate are honestly marked as planned modules, so ATMOSYN never fabricates unconnected data."* |
| **`1:10–1:35`** *(25s)* | **4. Predictive Intelligence** | Click **`Predictive Intelligence`**. Highlight **Peak Forecast Risk**, favorable outdoor windows, and **Comparative Activity Planning**. | *"Before any AI model runs, our deterministic Predictive Intelligence engine analyzes the next 24 future forecast hours to identify peak risk periods, comparatively favorable outdoor activity windows, and multi-pollutant trend slopes."* |
| **`1:35–1:55`** *(20s)* | **5. Historical Intelligence** | Click **`Historical Intelligence`**. Point to the 7-day trend chart and toggle **`14 Days`**. | *"Historical Intelligence tracks 7-, 14-, and 30-day CAMS baselines persisted in SQLite and Turso, giving both analysts and our autonomous agent a reliable historical reference point."* |
| **`1:55–2:35`** *(40s)* | **6. AI Mission Control (6-Step Agent & Firebase AI Logic)** | Click **`AI Mission Control`**. Point to the **`Hybrid AI Ready (PREFER_ON_DEVICE)`**, **`Gemini Nano`**, and **`App Check`** pills. Submit `"Investigate Lagos air quality and 7-day baseline shift"`. Watch `STEP 1–6` complete, then scroll through the tool ledger, **`IN_CLOUD`** (or **`ON_DEVICE`** if verified on Nano hardware) badge, and the **5-section report**. | *"At the heart of ATMOSYN is AI Mission Control. When I submit an investigation, our autonomous agent executes a verifiable six-step pipeline—Understand, Plan, Gather, Analyse, Report, and Explain. It calls three bounded FastAPI tools, computes the exact delta against the 7-day baseline, and invokes Firebase AI Logic using `InferenceMode.PREFER_ON_DEVICE`. When on-device Gemini Nano is ready in Chrome, synthesis runs locally; otherwise Firebase AI Logic seamlessly falls back to Cloud Gemini 3.5 Flash Lite—always displaying the authentic `inferenceSource` badge, latency, and a strict five-section grounded report."* |
| **`2:35–2:50`** *(15s)* | **7. City Intelligence & 4-City Comparison** | Click **`City Intelligence`**, show the live 4-city ranking and comparative table, then click **`Run 4-City AI Comparison →`** (or show the archived 4-city dossier in **`Intelligence Reports`**). | *"In City Intelligence, regional analysts can benchmark Lagos, Abuja, Nairobi, and Accra side by side—or trigger a five-tool autonomous multi-city investigation archived directly in Intelligence Reports."* |
| **`2:50–3:00`** *(10s)* | **8. Closing & Value Proposition** | Return to **Global Intelligence** overview. | *"By uniting deterministic atmospheric science, an auditable six-step agent, and Firebase AI Logic Hybrid Inference, ATMOSYN delivers trustworthy environmental intelligence—everywhere."* |

---

## 6. GitHub Readiness Audit (Part 5 — Read-Only)

| Check | Status | Confirmed Evidence |
| :--- | :---: | :--- |
| **MIT `LICENSE`** | **Complete** | `C:\Projects\atmosyn-ai\LICENSE` (`Copyright (c) 2026 ATMOSYN contributors`) |
| **Complete `README.md`** | **Complete** | Documents purpose, features, stack, Firebase AI Logic + hardware disclosure, setup, redacted env vars, single-worker startup, tests, limitations, and live link placeholders |
| **Architecture Docs** | **Complete** | `docs/ARCHITECTURE.md` includes Mermaid topology & 6-step sequence diagrams, API endpoints, P0 reliability, persistence, and proposed deployment |
| **`.gitignore` & Secret Exclusion** | **Verified Safe** | `git status -sb` confirms `frontend/.env.local`, `backend/data/*.db`, `artifacts/`, `node_modules/`, and `.venv/` are excluded. Zero secrets, API keys, or debug tokens are staged or tracked |
| **Git Commits & Remote** | **Pending User Approval** | `## No commits yet on main`; `git remote -v` is empty. No commits, pushes, or public repos created |

- **Recommended Public Repository Name:** `atmosyn-ai`
- **Recommended Repository Description:** `ATMOSYN — Geospatial Environmental Intelligence Platform powered by an Autonomous 6-Step AI Agent and Firebase AI Logic Hybrid Inference (Gemini Nano + Cloud Gemini) for #BuildHybridAI 2026.`

---

## 7. Deployment Readiness & Exact Instructions (Part 6 — Not Yet Deployed)

### Readiness Matrix
- **Render FastAPI Backend (`backend/`):** Ready. Must run **single worker** (`uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`) to preserve process-local Open-Meteo concurrency gate (`max_active == 1`) and `SingleFlightTTLCache`. Health check path: `/api/v1/health`.
- **Vercel Next.js Frontend (`frontend/`):** Ready (`npm run build` succeeds cleanly with `0` errors). Root directory: `frontend`.
- **Turso Persistence (`history_store.py`):** Ready. Setting `ATMOSYN_TURSO_DATABASE_URL` + `ATMOSYN_TURSO_AUTH_TOKEN` on Render activates `TursoHistoryStore` over Hrana v2 HTTPS (otherwise safely falls back to local SQLite).
- **CORS (`ATMOSYN_ALLOWED_ORIGINS`):** On Render, set `ATMOSYN_ALLOWED_ORIGINS=https://<your-vercel-app>.vercel.app,http://localhost:3000`.
- **Firebase Authorized Domains & App Check (`atmosyn-31ec2`):**
  - Add `<your-vercel-app>.vercel.app` to Firebase Authorized Domains (and Google Cloud API key HTTP referrers if restricted).
  - Provision a score-based **reCAPTCHA Enterprise** site key for `localhost` and `<your-vercel-app>.vercel.app` and set `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` in Vercel. Keep App Check in **Unenforced (Monitoring)** mode during judging unless verified end-to-end on the live Vercel domain. **Never** set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` in Vercel production.
- **Free-Tier Constraints:** Render Free Tier sleeps after 15 minutes (~30–45s cold-start wake time); include a brief note in Devpost testing instructions. Open-Meteo free-tier rate limits are mitigated by P0 pacing, 4-city batching, 300s live cache, and 10,800s stale fallback.

---

## 8. Final Devpost Submission Draft (Part 7 — Ready to Paste)

- **Project Title:** `ATMOSYN`
- **Tagline:** `Environmental Intelligence. Everywhere.`
- **GitHub URL:** `[PLACEHOLDER — https://github.com/<owner>/atmosyn-ai]`
- **Public Demo URL:** `[PLACEHOLDER — https://<atmosyn-app>.vercel.app]`
- **YouTube Video URL:** `[PLACEHOLDER — https://youtu.be/<video-id>]`

### Problem Statement
Rapidly growing African cities—Lagos, Abuja, Nairobi, and Accra—face recurring air-quality hazards from traffic, diesel generators, biomass burning, and Harmattan dust, yet physical roadside reference monitors remain scarce. Citizens and urban analysts are forced to choose between raw atmospheric model numbers with no actionable guidance or cloud-only AI chatbots that hallucinate readings and hide data provenance.

### Solution Description
**ATMOSYN** is a geospatial **Environmental Intelligence Platform** built around an **Autonomous 6-Step AI Agent** and **Firebase AI Logic Hybrid Inference (`InferenceMode.PREFER_ON_DEVICE`)**. It pairs a hardened FastAPI atmospheric engine (Open-Meteo Copernicus CAMS Global, deterministic 24-hour predictive risk windows, and SQLite/Turso historical baselines) with a 7-workspace Next.js geospatial UI where every AI answer is grounded strictly in verified tool outputs and delivered via a 5-section structured JSON contract.

### Firebase AI Logic Hybrid Inference Explanation
ATMOSYN integrates the official **Firebase AI Logic Web SDK (`firebase/ai` v12.19.0)** in `frontend/src/lib/firebase.ts` and `frontend/src/lib/hybridAssistant.ts`:
- Initializes **Firebase App Check (`ReCaptchaEnterpriseProvider`)** strictly before `getAI(app, { backend: new GoogleAIBackend() })`.
- Configures `getGenerativeModel()` with `mode: InferenceMode.PREFER_ON_DEVICE`, enforcing `FIVE_SECTION_RESPONSE_SCHEMA` (`Schema.object`) across both `onDeviceParams.promptOptions.responseConstraint` and `inCloudParams.generationConfig.responseSchema`.
- Exposes explicit user-triggered local initialization via `await model.initializeDeviceModel(onDownloadProgress)` without blocking report generation when Gemini Nano is downloadable—allowing natural, fast fallback to Cloud Gemini (`gemini-3.5-flash-lite`) with 25-second bounded timeouts and `AbortSignal` cancellation.
- Displays authentic `result.response.inferenceSource` (`ON_DEVICE` vs `IN_CLOUD`) and wall-clock latency (`ms`) on every report. *(Note: On-device Gemini Nano is SDK-wired and verified with simulated `window.LanguageModel` in automated tests; physical Desktop Chrome 139+ hardware verification is pending physical Nano hardware testing.)*

### Autonomous Agent & Main Features
- **6-Step Autonomous Agent (`UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN`):** Dynamically selects `3` FastAPI tools (single-city) or `5` tools (4-city regional comparison), computes deterministic 7-day baseline deltas, logs every tool's HTTP status and duration, and discloses unconnected domains rather than hallucinating.
- **7 Distinct Workspaces:** Global Intelligence (map-led observatory), AI Mission Control, Environmental Signals (with WHO benchmarks & 6-domain registry), Predictive Intelligence, Historical Intelligence, City Intelligence (4-city benchmarking), and Intelligence Reports (real dossier archive).
- **Implemented vs. Future Scope:** Operational today across Air Quality, Predictive Risk, Historical Trends, and Spatial Insights for Lagos, Abuja, Nairobi, and Accra. Weather meteorology and long-term climate intelligence are clearly marked planned architecture modules with no live provider connected.

### Technology Stack
`Next.js 16`, `React 18`, `TypeScript`, `Tailwind CSS`, `Leaflet`, `Firebase AI Logic (firebase/ai)`, `Firebase App Check`, `Gemini Nano`, `Gemini 3.5 Flash Lite`, `Python 3.12`, `FastAPI`, `Pydantic v2`, `SQLite (WAL)`, `Turso (libSQL)`, `Open-Meteo CAMS Global`, `Playwright`, `axe-core`, `pytest`.

### Innovation & Value Proposition
ATMOSYN demonstrates how hybrid AI should be engineered for real-world environmental decision support: deterministic atmospheric analytics first, auditable multi-tool autonomous reasoning second, privacy-preserving on-device preference with seamless cloud fallback third, and radical honesty about model resolution, inference provenance, and domain boundaries.

---

## 9. Verification Suite Results

| Suite | Result |
| :--- | :---: |
| **Backend `pytest` Regression Suite** (`0` backend files modified) | **153 / 153 Passed** (`89.61s`) |
| **Frontend TypeScript Check (`npx.cmd tsc --noEmit`)** | **Passed** (`0` errors) |
| **Frontend Production Build (`npm.cmd run build`)** | **Passed** (`Next.js 16.4.6` static prerender `3/3`) |
| **Playwright E2E + Responsive + WCAG 2.1 A/AA Accessibility** | **20 / 20 Passed** (`2.8m`, `0` axe-core violations) |
| **Live 4-City & Single-City AI Investigation (`localhost:3000`)** | **Passed** (`5/5` tools, `IN_CLOUD`, `3727 ms` & `3/3` tools, `IN_CLOUD`, `2901 ms`; `0` console/page errors) |
| **Documentation Synchronisation** | **Complete** (`README.md`, `docs/ARCHITECTURE.md`, `docs/ATMOSYN_P1_SUBMISSION_READINESS.md`, `docs/ATMOSYN_UI_REDESIGN_REPORT.md`, `docs/ATMOSYN_STEP5_FIX_REPORT.md`, and this report reconciled with final code & test output) |

---

## 10. Outstanding Blockers & Prioritised Final Actions (Awaiting User Approval)

1. **Blocker 1 — Public GitHub Repository:** Commit `C:\Projects\atmosyn-ai` on `main` and push to a public GitHub repo (`atmosyn-ai`). *(Requires explicit user approval.)*
2. **Blocker 2 — Cloud Deployment (Render + Vercel + App Check):** Deploy backend (`--workers 1`) to Render Free Tier, deploy frontend to Vercel, configure `ATMOSYN_ALLOWED_ORIGINS` and `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`, and verify live HTTPS end-to-end. *(Requires explicit user approval.)*
3. **Blocker 3 — 3-Minute YouTube Video Recording:** Record the timed demonstration script in Section 5 using the live deployed URL and upload to YouTube. *(User action.)*
4. **Blocker 4 — Devpost Submission:** Paste the final URLs into `README.md` and the Section 8 Devpost copy, attach screenshots from `artifacts/screenshots/final/`, and submit before **November 30, 2026, 11:00 PM WAT**.

