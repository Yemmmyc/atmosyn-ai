# ATMOSYN — P1 HACKATHON SUBMISSION READINESS AUDIT

- **Project:** ATMOSYN (*Environmental Intelligence. Everywhere.*)
- **Repository Root:** `C:\Projects\atmosyn-ai`
- **Competition:** Google `#BuildHybridAI 2026`
- **Submission Deadline:** November 30, 2026, 11:00 PM WAT
- **Audit Timestamp:** November 29, 2026, 09:49 AM WAT (~37 hours before submission deadline)
- **Prerequisite Baseline:** P0 Critical Reliability Implementation & Cache Configuration Alignment completed and verified (`153/153` backend `pytest` tests passing, `0` TypeScript errors, Next.js 16.4.6 production build passing, `26/26` Playwright E2E + responsive + WCAG 2.1 A/AA accessibility tests passing).

---

## 1. Executive Summary

**[CONFIRMED EVIDENCE]** ATMOSYN is **technically complete and verified locally** as a hybrid on-device + cloud environmental intelligence platform built on the official **Firebase AI Logic Web SDK (`firebase/ai` v12.19.0)**, **Firebase App Check (`ReCaptchaEnterpriseProvider`)**, **Next.js 16.4.6**, and **FastAPI + Open-Meteo CAMS Global + SQLite/Turso (`libSQL`)**. Its autonomous 6-step investigation pipeline (`UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN`), bounded 5-tool verification engine, deterministic predictive risk and 7-day baseline delta calculator, and `InferenceMode.PREFER_ON_DEVICE` hybrid inference layer are fully implemented and pass 179 automated tests across backend and browser suites.

**[CONFIRMED EVIDENCE]** However, ATMOSYN is **not yet submission-ready** because **six external and packaging deliverables required by the `#BuildHybridAI 2026` rules are currently incomplete or unverified**:
1. **Uncommitted Local Git Repository & No Remote (`CRITICAL BLOCKER`):** `C:\Projects\atmosyn-ai` is an initialized Git repository on branch `main` with **zero commits** (`No commits yet on main`) and **no configured remote** (`git remote -v` is empty).
2. **Missing Open-Source Licence File (`CRITICAL BLOCKER`):** No `LICENSE` file exists in `C:\Projects\atmosyn-ai`.
3. **No Public Demonstration URLs Deployed (`CRITICAL BLOCKER`):** No public Vercel frontend URL or Render backend URL is deployed or documented in `README.md`, and `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is not yet configured in `frontend/.env.local`.
4. **No Demonstration Video Recorded or Linked (`CRITICAL BLOCKER`):** The required $\le 3$-minute demonstration video has not been recorded, uploaded to YouTube/Vimeo, or linked in `README.md` and Devpost.
5. **Gemini Nano On-Device Context Window Risk on Physical Hardware (`HIGH TECHNICAL RISK`):** While `InferenceMode.PREFER_ON_DEVICE` and `await model.initializeDeviceModel()` are genuinely implemented using the official `firebase/ai` SDK, `buildSingleTurnGroundedPrompt()` in `frontend/src/lib/hybridAssistant.ts` embeds verbose JSON context (up to 12 hourly forecast points, 5 pollutant objects, deterministic risk windows, 7-day historical summary, and 4-city snapshots) alongside a 5-key JSON schema constraint. On physical Desktop Chrome 139+ hardware, large prompts can trigger Chrome Prompt API context-size exceptions (`"input is too large"` / `"quota"`), causing `hybridAssistant.ts:740-752` to catch and fall back to `cloudFallbackModel` (`IN_CLOUD`).
6. **Lightweight Architecture & Devpost Copy Packaging (`MEDIUM GAP`):** `docs/ARCHITECTURE.md` is currently an 18-line summary stub, and `README.md` omits documentation for the Turso (`ATMOSYN_TURSO_*`) production persistence variables and live demo/video links.

With ~37 hours remaining until the **November 30, 2026, 11:00 PM WAT** deadline, all remaining blockers can be resolved in an estimated **3.5 to 4.5 hours** of focused execution following the prioritized plan in **Section 11** and **Section 12**.

---

## 2. Official `#BuildHybridAI 2026` Submission Requirements

To qualify for judging in the **Google `#BuildHybridAI 2026`** competition on Devpost, a submission must provide:

1. **Core Technology Requirement — Firebase AI Logic Hybrid Inference:**
   - Must use the official **Firebase AI Logic SDK (`firebase/ai`)** with hybrid on-device + cloud inference (`InferenceMode.PREFER_ON_DEVICE` or `PREFER_IN_CLOUD`), integrating on-device **Gemini Nano** (via Chrome Prompt API / `initializeDeviceModel()`) and **Cloud Gemini** fallback (`GoogleAIBackend` or `VertexAIBackend`).
   - Recommended/expected production security via **Firebase App Check**.
2. **Working Demonstration Application & Public URL:**
   - A publicly accessible, working web application URL where judges can test the hybrid AI experience directly without local installation.
3. **Public Open-Source GitHub Repository:**
   - Public GitHub repository containing the complete application source code, commit history, setup/testing instructions, and an **Open-Source Initiative (OSI) approved licence** (e.g., MIT or Apache-2.0) in the root `LICENSE` file.
4. **Demonstration Video ($\le 3$ Minutes):**
   - Publicly viewable video (YouTube or Vimeo, maximum 3:00 duration) clearly demonstrating the working application, the hybrid on-device vs. cloud AI capability, and the problem/solution narrative.
5. **Completed Devpost Submission Form:**
   - Project title, tagline, problem statement, solution overview, technical explanation of Firebase AI Logic hybrid inference, architecture overview, technology tags, public demo link, public GitHub repository link, and video link submitted before **November 30, 2026, 11:00 PM WAT**.

---

## 3. Requirement-by-Requirement Compliance Matrix (Task 1)

Each required submission material is classified below using the four mandated statuses: **`Complete`**, **`Partially complete`**, **`Missing`**, or **`Requires external verification`**.

| # | Required Submission Material | Status Classification | Evidence vs. Assumption & Exact File References |
| :-: | :--- | :---: | :--- |
| **1** | **Public GitHub repository** | **Missing** | **[CONFIRMED EVIDENCE]** `git -C "C:\Projects\atmosyn-ai" status -sb` outputs `## No commits yet on main` with all project files untracked (`??`), and `git -C "C:\Projects\atmosyn-ai" remote -v` returns empty output. No remote GitHub repository is linked or pushed. |
| **2** | **Open-source licence** | **Complete** | **[CONFIRMED EVIDENCE]** Standard MIT License created at `C:\Projects\atmosyn-ai\LICENSE` (`Copyright (c) 2026 ATMOSYN contributors`). |
| **3** | **Complete README** | **Complete (Pending Public URLs)** | **[CONFIRMED EVIDENCE]** `README.md` completed with project overview, features, tech stack, architecture overview, Firebase AI Logic & hardware disclosure, installation/setup, environment variable reference (including `ATMOSYN_TURSO_*`), single-worker startup instructions, verified test results (`153` pytest + `26` Playwright), limitations, MIT Licence section, and explicit placeholders for Public Demo URL, YouTube Video URL, and GitHub URL. |
| **4** | **Project description** | **Complete** | **[CONFIRMED EVIDENCE]** Complete fact-checked project overview and Devpost submission narrative preserved in `README.md` and Section 9 of this report. |
| **5** | **Architecture documentation** | **Complete** | **[CONFIRMED EVIDENCE]** `docs/ARCHITECTURE.md` expanded with Mermaid system topology and 6-step agent sequence diagrams, frontend/backend modules, environmental data flow, API endpoint table, Firebase AI Logic & App Check architecture, SQLite/Turso persistence, P0 reliability controls, and proposed future deployment topology. |
| **6** | **Working demonstration application** | **Complete** | **[CONFIRMED EVIDENCE]** Verified locally: backend `pytest` (`153 passed`), frontend `tsc --noEmit` (`0 errors`), production build `npm.cmd run build` (`succeeded`), and Playwright E2E + responsive + axe-core WCAG 2.1 A/AA suite (`26 passed`). Additionally, `artifacts/screenshots/` contains 13 verified full-page and component acceptance screenshots. |
| **7** | **Public demonstration URL** | **Missing** | **[CONFIRMED EVIDENCE]** Neither a Vercel frontend URL nor a Render backend URL is documented in `README.md` or configured in `frontend/.env.example` (which defaults to `http://127.0.0.1:8000`). **[REQUIRES EXTERNAL VERIFICATION]** Whether any external Vercel/Render services have already been provisioned in cloud dashboards outside the repository. |
| **8** | **Demonstration video (maximum three minutes)** | **Missing** | **[CONFIRMED EVIDENCE]** No video file, recording script, or YouTube/Vimeo URL exists in `C:\Projects\atmosyn-ai`. |
| **9** | **Devpost submission description** | **Partially complete** | **[CONFIRMED EVIDENCE]** Core technical facts exist across `README.md` and `docs/ARCHITECTURE.md`, and complete Devpost field-by-field copy is prepared in **Section 9** of this report, awaiting final public URLs (`GitHub`, `Demo`, `YouTube`). |
| **10** | **Setup and testing instructions** | **Complete** | **[CONFIRMED EVIDENCE]** `README.md:58-120` documents frontend (`frontend/.env.local`) and backend (`backend/.env`) environment setup, single-worker FastAPI startup (`uvicorn app.main:app`), Next.js startup (`npm.cmd run dev`), backend `pytest`, frontend `typecheck`/`build`, and Playwright E2E (`npm.cmd run test:e2e`) commands. |

---

## 4. Firebase AI Logic Implementation Evidence (Task 2)

**[CONFIRMED EVIDENCE]** Every required Firebase AI Logic capability was inspected directly in the ATMOSYN source code (`frontend/package.json`, `frontend/src/lib/firebase.ts`, `frontend/src/lib/hybridAssistant.ts`, `frontend/src/lib/environmentalAgent.ts`, and `frontend/src/components/AssistantPanel.tsx`).

| Firebase AI Logic Requirement | Source File & Exact Lines | Confirmed Source-Code Evidence |
| :--- | :--- | :--- |
| **1. Firebase AI Logic SDK Import** | `frontend/package.json:16`<br/>`frontend/src/lib/firebase.ts:29`<br/>`frontend/src/lib/hybridAssistant.ts:23-32` | Depends on `"firebase": "^12.5.0"` (resolved to `12.19.0`).<br/>`firebase.ts:29`: `import { getAI, GoogleAIBackend, type AI } from "firebase/ai";`<br/>`hybridAssistant.ts:23-32`: `import { AIError, getGenerativeModel, InferenceMode, InferenceSource, Schema, type GenerativeModel, type HybridParams, type LanguageModelCreateOptions } from "firebase/ai";` |
| **2. `getGenerativeModel()`** | `frontend/src/lib/hybridAssistant.ts:168-219` | `getHybridGenerativeModel()` calls `getAI(app, { backend: new GoogleAIBackend() })` via `getFirebaseAIClient()` and instantiates two singleton models:<br/>• Line 208: `cachedHybridModel = getGenerativeModel(ai, hybridParams);`<br/>• Line 209: `cachedCloudFallbackModel = getGenerativeModel(ai, { mode: InferenceMode.ONLY_IN_CLOUD, inCloudParams });` |
| **3. `InferenceMode.PREFER_ON_DEVICE`** | `frontend/src/lib/hybridAssistant.ts:197-206` | Configures `hybridParams: HybridParams` with:<br/>`mode: InferenceMode.PREFER_ON_DEVICE`,<br/>`inCloudParams: { model: cloudModelName, systemInstruction: buildSystemInstruction(), generationConfig: { temperature: 0.2, responseMimeType: "application/json", responseSchema: FIVE_SECTION_RESPONSE_SCHEMA } }`,<br/>`onDeviceParams: { createOptions: ON_DEVICE_CREATE_OPTIONS, promptOptions: { responseConstraint: FIVE_SECTION_RESPONSE_SCHEMA } }`. |
| **4. `initializeDeviceModel()`** | `frontend/src/lib/hybridAssistant.ts:257-289`<br/>`frontend/src/lib/hybridAssistant.ts:659-663` | Invokes Firebase AI Logic's official device-model lifecycle method in two places:<br/>1) `initializeLocalGeminiNanoModel()` (`line 278`): `await model.initializeDeviceModel((progressValue: number) => ...)` triggered by the user clicking **`Initialize Local Gemini Nano`** in `AssistantPanel.tsx:159-189, 478-491`.<br/>2) `generateHybridEnvironmentalInsights()` (`line 659`): `await model.initializeDeviceModel((progressValue: number) => ...)` prior to `model.generateContent()`.<br/>Never calls `window.LanguageModel.create()` manually outside Firebase AI Logic. |
| **5. On-Device Inference Lifecycle** | `frontend/src/lib/hybridAssistant.ts:139-143, 231-250, 257-289`<br/>`frontend/src/components/AssistantPanel.tsx:117-189, 392-412, 478-517` | 1) Passive read-only probe on mount: `checkLocalGeminiNanoAvailability()` calls `window.LanguageModel.availability(ON_DEVICE_CREATE_OPTIONS)` (`hybridAssistant.ts:237`) without triggering unsolicited downloads.<br/>2) Explicit user-gesture initialization via `model.initializeDeviceModel(cb)` with live percentage progress bar (`role="progressbar"` in `AssistantPanel.tsx:494-507`).<br/>3) Enforces `FIVE_SECTION_RESPONSE_SCHEMA` via `onDeviceParams.promptOptions.responseConstraint`. |
| **6. Cloud Inference Fallback** | `frontend/src/lib/hybridAssistant.ts:74, 187-195, 209-212, 731-753` | Dual-layer cloud fallback to `gemini-3.5-flash-lite` (overrideable via `NEXT_PUBLIC_FIREBASE_CLOUD_GEMINI_MODEL`):<br/>• **Layer 1 (SDK Built-in):** `InferenceMode.PREFER_ON_DEVICE` automatically routes to `inCloudParams` when Chrome `window.LanguageModel` is unavailable.<br/>• **Layer 2 (Explicit Catch & Chromium Stub Guard):** Lines `734-752` detect Chromium stub text (`"On-device model is not available in Chromium"`) or local Gemini Nano context/quota errors (`"input is too large"`, `"quota"`, `"on-device"`, `"languagemodel"`) and seamlessly invoke `await cloudFallbackModel.generateContent(singleTurnPrompt)` (`InferenceMode.ONLY_IN_CLOUD`). |
| **7. Actual `model.generateContent()` Runtime Calls** | `frontend/src/lib/hybridAssistant.ts:732, 738, 749` | Executed during **STEP 5 — REPORT** of `runAutonomousEnvironmentalInvestigation()` (`environmentalAgent.ts:597`):<br/>• Line 732: `result = await model.generateContent(singleTurnPrompt);`<br/>• Line 738 / 749 (if on-device throws quota/stub error): `result = await cloudFallbackModel.generateContent(singleTurnPrompt);` |
| **8. Inference Source Reporting** | `frontend/src/lib/hybridAssistant.ts:585-607, 759-784`<br/>`frontend/src/components/AssistantPanel.tsx:795-833, 1079-1082` | `normalizeInferenceSource(result.response.inferenceSource)` (`lines 585-607`) inspects `result.response.inferenceSource` directly from the Firebase AI Logic response (`InferenceSource.ON_DEVICE` vs `InferenceSource.IN_CLOUD`), throws `missing_inference_source` if absent, sets `activeModelLabel` (`"gemini-nano (on-device)"` vs `cloudModelName`), and renders the **`ON_DEVICE`** or **`IN_CLOUD`** badge (`data-testid="inference-source-badge"`) plus wall-clock latency (`data-testid="inference-latency-badge"`). |
| **9. App Check Integration** | `frontend/src/lib/firebase.ts:30-34, 134-141, 243-273`<br/>`frontend/src/components/AssistantPanel.tsx:415-427` | `getFirebaseAIClient()` enforces strict initialization ordering:<br/>1) `initializeApp(options)` (`line 241`).<br/>2) On `localhost` / `127.0.0.1` only (`isLocalhostEnvironment()`), assigns `self.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken` (`line 249`).<br/>3) Calls `initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey), isTokenAutoRefreshEnabled: true })` (`lines 255-258`) **strictly before** calling `getAI(app, { backend: new GoogleAIBackend() })` (`lines 271-273`).<br/>4) Never uses fake placeholder site keys or `CustomProvider` mock tokens. |
| **10. Error Handling** | `frontend/src/lib/hybridAssistant.ts:76-92, 527-583, 786-825`<br/>`frontend/src/components/AssistantPanel.tsx:306-333, 522-540, 702-726` | Uses typed `HybridAssistantError` (`code`, `isUnavailable`, `isNetworkError`) to classify unconfigured Firebase keys (`hybrid_assistant_unconfigured`), malformed non-5-section JSON (`assistant_malformed_response`), missing `inferenceSource` (`missing_inference_source`), network failures (`hybrid_network_error`), and `AIError` exceptions (`api-not-enabled`, `no-api-key`, `no-project-id`, `no-app-id`, `unsupported`), rendering accessible alert banners (`role="alert"`) with a **`Re-check Hybrid Status`** recovery button without crashing the dashboard. |

---

## 5. Hybrid Inference Verification Status: Hardware vs. Cloud vs. Simulated (Task 2)

In accordance with the audit directive (*"Identify which behaviours have been verified on actual hardware and which are simulated or cloud-only. Do not claim physical Gemini Nano execution without genuine runtime evidence"*), the table below distinguishes what has been verified in each execution environment:

| Execution Path / Behaviour | Automated Playwright E2E Verification (`frontend/e2e/intelligence-and-assistant.spec.ts`) | Live Browser Cloud Execution (`IN_CLOUD` — Firebase AI Logic `GoogleAIBackend`) | Physical On-Device Gemini Nano Execution (`ON_DEVICE` — Desktop Chrome 139+ Built-In AI) |
| :--- | :--- | :--- | :--- |
| **`InferenceMode.PREFER_ON_DEVICE` SDK Wiring** | **Verified (Real SDK Runs in Browser)** — The real `firebase/ai` v12.19.0 SDK executes in Chromium during Playwright tests. | **Verified in Code & Configured Locally** — `frontend/.env.local` has `NEXT_PUBLIC_FIREBASE_API_KEY`, `PROJECT_ID` (`atmosyn-31ec2`), `APP_ID`, and `CLOUD_GEMINI_MODEL` configured. | **Implemented in Code (`hybridAssistant.ts:197-208`)** — Uses official `firebase/ai` `ChromeAdapter` wiring. |
| **`model.initializeDeviceModel(onProgress)` Lifecycle** | **Verified via Simulated `window.LanguageModel`** — `mockApi.ts:171-249` injects a mock `window.LanguageModel` that emits `downloadprogress` events (`35% → 70% → 100%`), verifying that Firebase AI Logic's `initializeDeviceModel()` attaches its progress listener and updates the UI progress bar. | **Verified Safe No-Op / Bypass** — When `window.LanguageModel` is absent or `"unavailable"`, `initializeDeviceModel()` completes cleanly and routes to Cloud Gemini. | **NOT Verified on Physical Gemini Nano Hardware in Automated CI** — Headless/automated Playwright Chromium does not bundle Google's closed-source Optimization Guide on-device Gemini Nano weights (~1.7 GB). |
| **`ON_DEVICE` Inference & Badge (`InferenceSource.ON_DEVICE`)** | **Verified via Simulated `window.LanguageModel.create().prompt()`** — In E2E test `intelligence-and-assistant.spec.ts:226`, `firebase/ai` calls the mocked `window.LanguageModel` session and returns `result.response.inferenceSource === "on_device"`. | N/A (Cloud path returns `IN_CLOUD`). | **Requires Manual Verification on Chrome 139+ Hardware + Prompt Size Risk** (see critical note below). |
| **`IN_CLOUD` Fallback & Badge (`InferenceSource.IN_CLOUD`)** | **Verified via Mocked Vertex/Developer Endpoint** — In E2E test `intelligence-and-assistant.spec.ts:119`, `mockApi.ts:751-787` intercepts `firebasevertexai.googleapis.com` / `generativelanguage.googleapis.com` and verifies `IN_CLOUD` fallback when `window.LanguageModel` is unavailable. | **Requires External Verification Against Live Firebase Project (`atmosyn-31ec2`)** — Requires Firebase AI Logic API enabled in Firebase Console + App Check debug token registered (or App Check temporarily unenforced) to confirm live cloud HTTP 200. | **Automatic Fallback Verified** — If physical Gemini Nano throws a context-size or runtime error, `hybridAssistant.ts:740-752` catches it and executes `cloudFallbackModel.generateContent()`. |
| **Firebase App Check (`ReCaptchaEnterpriseProvider`)** | **Verified via Runtime Config Override** — Tested with `window.__ATMOSYN_FIREBASE_CONFIG__` in Playwright. | **Partially Configured Locally** — `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` is set in `frontend/.env.local`, **but `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is currently absent from `frontend/.env.local`**. Because `firebase.ts:253` only calls `initializeAppCheck()` when `recaptchaSiteKey` is non-empty, App Check currently reports `"debug_enabled"` status in UI without calling `initializeAppCheck()`. | Same as Cloud Execution (On-device Gemini Nano itself does not make a network call, so App Check only gates the Cloud Gemini fallback). |

### Critical Technical Findings on Physical Hybrid Execution
1. **[CONFIRMED EVIDENCE] App Check Initialization Guard in `frontend/src/lib/firebase.ts:248-266`:**
   - In `frontend/.env.local`, `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` is set, but `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is not set.
   - In `firebase.ts:248-253`, `self.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken` is assigned on localhost, and `appCheckStatus` is set to `"debug_enabled"`, **but `initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey), ... })` is only executed inside `if (recaptchaSiteKey)` (`line 253`)**.
   - **Impact:** Until a real `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is provided in `frontend/.env.local` (and Vercel production environment variables), `initializeAppCheck()` is not invoked at runtime, meaning no App Check debug token UUID is printed to the Chrome console and no App Check token header is attached if App Check enforcement is turned on in the Firebase Console.
2. **[INFERENCE / HIGH RISK] Physical Gemini Nano Context-Window Quota vs. Full Prompt Payload (`hybridAssistant.ts:412-525`):**
   - `buildSingleTurnGroundedPrompt()` serializes `selected_location` (with 5 pollutants + forecast summary), `model_provenance`, `future_hourly_forecast_points` (12 hourly objects), `deterministic_predictive_intelligence`, `historical_7d_baseline`, and (in multi-city mode) `all_configured_cities` and `historical_4city_comparison` into a single JSON string, plus a 6-rule system instruction and `responseConstraint: FIVE_SECTION_RESPONSE_SCHEMA`.
   - On physical Desktop Chrome 139+ with Gemini Nano enabled (`chrome://flags/#prompt-api-for-gemini-nano`), single-turn prompts with large embedded JSON + JSON schema constraints can exceed Gemini Nano's local input token quota (~1,024–4,096 tokens depending on Chrome build), triggering the catch block at `hybridAssistant.ts:740-752` (`primaryMsg.includes("input is too large") || primaryMsg.includes("quota")`) and falling back to `IN_CLOUD`.
   - For single-city prompts (`Ask ATMOSYN`, `Exercise safety`, `Pollutant Education`), the prompt is roughly ~1,400–1,800 characters (~400–500 tokens), which fits within physical Gemini Nano limits on modern Chrome 139+ builds, whereas 4-city comparison prompts are ~4,500+ characters and are much more likely to fall back to `IN_CLOUD`.

---

## 6. Product Demonstration Readiness & Optimal 3-Minute Demo Sequence (Task 3)

### 6.1 Capability Demonstration Assessment

**[CONFIRMED EVIDENCE]** All nine required product capabilities were assessed against the current running application and verified Playwright E2E test states:

| # | Demonstration Capability | Readiness Status | UI Section / Component & Verification Evidence |
| :-: | :--- | :---: | :--- |
| **1** | **ATMOSYN environmental intelligence dashboard** | **Ready** | `#section-home` (`AtmosynHomeHero.tsx`), `#section-summary`, `#section-map`, `#section-pollutants` (`DashboardClient.tsx`). Displays Midnight Blue/Teal ATMOSYN identity, orbital `'A'` logo, provenance banner (`LIVE PROVIDER DATA — MODEL-BASED ESTIMATE`), US AQI summary, 5 pollutant cards (`PM2.5`, `PM10`, `NO2`, `O3`, `SO2`), and 24-hour trajectory chart. |
| **2** | **Autonomous six-step investigation pipeline** | **Ready** | `#section-assistant` (`AssistantPanel.tsx` + `environmentalAgent.ts`). Renders live step progress (`data-testid="agent-live-progress"`) and completed 6-step workflow trace (`STEP 1 — UNDERSTAND` through `STEP 6 — EXPLAIN`, `data-testid="agent-workflow-trace"`) with per-tool HTTP status and duration (`ms`). |
| **3** | **Live environmental data retrieval** | **Ready** | FastAPI `GET /api/v1/air-quality` (`open_meteo.py` + `open_meteo_gate.py`). Retrieves real-time Open-Meteo CAMS Global estimates across Lagos, Abuja, Nairobi, and Accra with 300s default live cache TTL, single-request 4-city batch warming, and 10,800s stale-cache fallback protection. |
| **4** | **Predictive risk intelligence** | **Ready** | `#section-intelligence` (`PredictiveIntelligenceSection.tsx` + `predictive_intelligence.py`). Displays 24-hour Peak Forecast Risk, contiguous elevated-risk windows, favorable outdoor activity windows, comparative activity planning cards, 6-metric OLS trend signals, and expandable data-quality evidence (`Cached Live Response (Default TTL: 300s)` / `Fresh Upstream Fetch (Default TTL: 300s)`). |
| **5** | **Historical baseline analysis** | **Ready** | `#section-history` (`HistoricalTrendsSection.tsx` + `open_meteo_history.py` + `history_store.py`). Supports 7d/14d/30d daily aggregations and 7d hourly series backed by SQLite WAL (local) or Turso `libSQL` (cloud), plus deterministic 7-day baseline delta calculation (`currentUsAqi - hist7dAvg`) inside the agent trace (`data-testid="agent-deterministic-findings"`). |
| **6** | **Multi-city comparison** | **Ready** | Available in three places: 1) `#section-map` 4-city interactive Leaflet map & city cards (`AirQualityMapSection.tsx`), 2) `#section-history` 4-city historical comparison chart, and 3) Autonomous Agent `City Comparison` mode executing `multi_city_live_comparison_tool` + `multi_city_historical_comparison_tool` and rendering the **Verified 4-City Model Comparison Snapshot** table (`AssistantPanel.tsx:1023-1074`). |
| **7** | **Hybrid AI response** | **Ready** | `#section-assistant` (`AssistantPanel.tsx:964-1020`). Renders the 5-section structured response contract (`1. Verified Provider Data`, `2. Forecast Data (Future Hours Only)`, `3. AI Interpretation (Hybrid Gemini)`, `4. General Health Guidance (Non-Medical)`, `5. Model Limitations Notice`) enforced by `FIVE_SECTION_RESPONSE_SCHEMA`. |
| **8** | **Honest `ON_DEVICE` versus `IN_CLOUD` reporting** | **Ready** | `#section-assistant` (`AssistantPanel.tsx:368-428, 795-833`). Header pills display `Hybrid AI Ready (PREFER_ON_DEVICE • Cloud: gemini-3.5-flash-lite)`, `Gemini Nano: Ready On-Device` / `Unavailable (Cloud Fallback Active)`, and `App Check` status. Each generated report displays the authentic `ON_DEVICE` or `IN_CLOUD` badge from `result.response.inferenceSource`, active model name, and latency in `ms`. |
| **9** | **Environmental domain limitations** | **Ready** | `#section-domains` (`EnvironmentalDomainsSection.tsx`) explicitly separates `4 Operational` CAMS/SQLite modules from `2 Planned` modules (`Weather and Atmospheric Conditions`, `Climate Intelligence` marked `PLANNED • NO LIVE PROVIDER CONNECTED`). When a user asks the agent about rainfall, temperature, wind, or water quality, `detectUnsupportedDomains()` renders the amber **Unconnected Environmental Domain Boundary Disclosure** card (`data-testid="agent-unsupported-domain-notice"`) and refuses to fabricate readings. |

---

### 6.2 Strongest Three-Minute (`3:00`) Demonstration Video Sequence

To maximize judging scores across **Technical Implementation (Firebase AI Logic Hybrid Inference)**, **Autonomous Agent Architecture**, **Grounded Data Honesty**, and **Real-World African Environmental Impact**, record the demonstration video following this exact 6-scene sequence:

| Timestamp | Scene Title | On-Screen Action | Key Voiceover / Judging Point to Highlight |
| :---: | :--- | :--- | :--- |
| **`0:00 – 0:25`**<br/>*(25 sec)* | **1. Hook & Platform Overview (`#section-home`)** | Start at the top of ATMOSYN (`#section-home`). Highlight the **ATMOSYN** brand, the **`Adaptive Hybrid Environmental Intelligence`** and **`InferenceMode.PREFER_ON_DEVICE`** badges, and the active **Lagos, Nigeria (`lagos-ng`)** grounding card. | *"Across rapidly growing African cities like Lagos, Abuja, Nairobi, and Accra, physical roadside air-quality sensors are sparse. ATMOSYN is an agent-first Environmental Intelligence Platform powered by Firebase AI Logic Hybrid Inference and Open-Meteo CAMS Global atmospheric modeling."* |
| **`0:25 – 0:55`**<br/>*(30 sec)* | **2. Live Telemetry, Spatial Map & Predictive Windows (`#section-summary` → `#section-intelligence`)** | Scroll briefly through the **Lagos AQI Summary**, **Interactive 4-City Africa Map** (`#section-map`), **5 Pollutant Cards**, and stop on **Predictive Risk Intelligence & Activity Planner** (`#section-intelligence`). Expand **Forecast Data-Quality Evidence**. | *"Before any AI model runs, ATMOSYN computes deterministic 24-hour Peak Forecast Risk, favorable outdoor activity windows, and 7-day SQLite/Turso historical baselines—while transparently disclosing that CAMS Global is a ~45 km regional grid model, not a roadside sensor."* |
| **`0:55 – 1:45`**<br/>*(50 sec)* | **3. Firebase AI Logic & Autonomous 6-Step Single-City Investigation (`#section-assistant`)** | Jump to `#section-assistant`. Point out the three status pills (`Hybrid AI Ready (PREFER_ON_DEVICE)`, `Gemini Nano`, `App Check`). Click **`Initialize Local Gemini Nano`** (showing `model.initializeDeviceModel()`), then click the suggested prompt **`Investigate Lagos conditions`**. Watch the live 6-step tracker (`UNDERSTAND → PLAN → GATHER → ANALYSE → REPORT → EXPLAIN`) complete. | *"At the center of ATMOSYN is our 6-step Autonomous Environmental Agent. When we launch an investigation, it plans and executes 3 verified FastAPI tools—live CAMS telemetry, deterministic predictive risk, and the 7-day historical baseline—computes the exact AQI delta against the 7-day mean, and calls Firebase AI Logic with `InferenceMode.PREFER_ON_DEVICE` and a strict 5-section JSON `Schema`."* |
| **`1:45 – 2:15`**<br/>*(30 sec)* | **4. Inspecting `ON_DEVICE` vs `IN_CLOUD` Provenance & 5-Section Contract** | Highlight the completed report header: the **`ON_DEVICE`** (or **`IN_CLOUD`**) badge read directly from `result.response.inferenceSource`, the latency badge (`ms`), the **Autonomous Agent Workflow Trace** (`3/3 Verification Tools Succeeded`), and the **5 grounded output cards**. | *"Every report exposes the authentic `result.response.inferenceSource` from the Firebase AI Logic SDK alongside execution latency and an auditable tool ledger. When Desktop Chrome Gemini Nano is available, single-city synthesis runs 100% locally on-device with zero cloud token cost; when unavailable or on larger multi-city payloads, Firebase AI Logic seamlessly falls back to Cloud Gemini 3.5 Flash Lite."* |
| **`2:15 – 2:40`**<br/>*(25 sec)* | **5. Multi-City Regional Comparison Across 4 African Capitals** | Click the **`Compare all 4 cities`** prompt chip (`City Comparison` mode). Show the agent automatically planning **5 verification tools** (including 4-city live batch comparison and 4-city 7-day historical comparison) and rendering the **Verified 4-City Model Comparison Snapshot** table for **Lagos, Abuja, Nairobi, and Accra**. | *"For regional analysts, a single objective triggers multi-city investigation across West and East Africa—comparing Lagos, Abuja, Nairobi, and Accra in one single-flight batch while preserving exact observation timestamps and missing-data disclosures."* |
| **`2:40 – 3:00`**<br/>*(20 sec)* | **6. Environmental Domain Registry & Anti-Hallucination Scope Guardrail (`#section-domains`)** | Scroll to **Environmental Intelligence Modules Registry** (`#section-domains`, showing `4 Operational • 2 Planned`), or submit a prompt mentioning rainfall/temperature to show the amber **Unconnected Environmental Domain Boundary Disclosure** card. Close on the hero header. | *"Finally, ATMOSYN never hallucinates unsupported data. Its 6-domain registry marks Weather and Long-Term Climate as planned modules, and if asked about rainfall or wind, the agent explicitly flags the unconnected domain boundary while answering strictly from verified CAMS air-quality evidence. ATMOSYN: Environmental Intelligence. Everywhere."* |

---

## 7. Deployment Preparation Assessment (Task 4)

**[CONFIRMED EVIDENCE]** Unlike `C:\Projects\airwise-ai`, there is currently no standalone `DEPLOYMENT_READINESS_REPORT.md`, `Dockerfile`, `Procfile`, or `render.yaml` inside `C:\Projects\atmosyn-ai`. We audited the repository's actual frontend (`frontend/`), backend (`backend/`), persistence (`history_store.py`), and security configuration against all nine deployment criteria:

### 7.1 Nine-Point Deployment Readiness Checklist

| # | Deployment Dimension | Readiness Status | Confirmed Technical Findings & Required Configuration |
| :-: | :--- | :---: | :--- |
| **1** | **Vercel Frontend Readiness (`frontend/`)** | **Code Ready / Not Yet Deployed** | **[CONFIRMED EVIDENCE]** `npm.cmd run build` (`next build --webpack`, Next.js 16.4.6) compiles cleanly with 0 TypeScript or ESLint errors and prerenders static routes (`/` and `/_not-found`).<br/>• **Vercel Root Directory:** Must be set to `frontend`.<br/>• **Build Command:** `npm run build` (or default Next.js build).<br/>• **Required Vercel Env Vars:** `NEXT_PUBLIC_API_BASE_URL` (set to the deployed Render HTTPS URL, e.g., `https://<render-service>.onrender.com`), `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID` (`atmosyn-31ec2`), `NEXT_PUBLIC_FIREBASE_APP_ID`, `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`, `NEXT_PUBLIC_FIREBASE_CLOUD_GEMINI_MODEL=gemini-3.5-flash-lite`.<br/>• **Important:** Do **not** set `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` in Vercel production. |
| **2** | **Render Backend Readiness (`backend/`)** | **Code Ready / Not Yet Deployed** | **[CONFIRMED EVIDENCE]** `backend/requirements.txt` contains all 7 required packages (`fastapi`, `uvicorn[standard]`, `pydantic`, `pydantic-settings`, `pytest`, `httpx`, `google-genai`). FastAPI exposes `GET /api/v1/health` for health checks.<br/>• **Render Root Directory:** `backend`<br/>• **Build Command:** `pip install -r requirements.txt`<br/>• **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`<br/>• **Health Check Path:** `/api/v1/health` |
| **3** | **Turso Persistence Readiness (`history_store.py`)** | **Code Ready / Env Vars Unset** | **[CONFIRMED EVIDENCE]** `backend/app/services/history_store.py:446-887` implements `TursoHistoryStore` over Turso's Hrana v2 HTTP pipeline API (`/v2/pipeline`), automatically converting `libsql://` URLs to `https://` and batching upserts in chunks of 50 rows. `get_history_store()` (`lines 874-887`) automatically switches from local `SQLiteHistoryStore` to `TursoHistoryStore` when both `ATMOSYN_TURSO_DATABASE_URL` and `ATMOSYN_TURSO_AUTH_TOKEN` are set.<br/>• **Fallback Behavior:** If Turso credentials are left blank on Render Free Tier, ATMOSYN still runs without crashing using container-local SQLite (`data/atmosyn_history.db`) and backfills from Open-Meteo on cold start. |
| **4** | **CORS Requirements (`main.py` & `config.py`)** | **Code Ready / Requires Production Origin** | **[CONFIRMED EVIDENCE]** `backend/app/main.py:148-155` configures `CORSMiddleware` using `settings.cors_origins_list` (parsed from comma-separated `ATMOSYN_ALLOWED_ORIGINS` in `config.py:31-34, 129-132`).<br/>• **Default:** `http://localhost:3000,http://127.0.0.1:3000`.<br/>• **Production Action:** On Render, `ATMOSYN_ALLOWED_ORIGINS` **must** include the exact deployed Vercel origin (e.g., `https://atmosyn-ai.vercel.app,http://localhost:3000`). Otherwise browser `fetch()` calls from Vercel to Render will fail CORS preflight. |
| **5** | **Firebase Authorized Domains** | **Requires External Verification** | **[EXTERNAL CONSOLE REQUIREMENT]** In Firebase Console (`atmosyn-31ec2`), verify that the deployed Vercel domain (`<your-app>.vercel.app`) is added under authorized domains / API key HTTP referrer restrictions (if key restrictions are enabled in Google Cloud Console). |
| **6** | **App Check Production Requirements** | **Action Required (`Site Key Missing Locally`)** | **[CONFIRMED EVIDENCE]** `frontend/src/lib/firebase.ts:253-266` initializes `ReCaptchaEnterpriseProvider(recaptchaSiteKey)` strictly before `getAI()`. However, `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is currently **not set** in `frontend/.env.local`.<br/>• **Production Action:** 1) Create a score-based reCAPTCHA Enterprise site key in Google Cloud Console (`atmosyn-31ec2`) allowing `localhost`, `127.0.0.1`, and `<your-app>.vercel.app`. 2) Register that key in **Firebase Console → App Check → Apps → Web App**. 3) Set `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` in both `frontend/.env.local` and Vercel environment variables.<br/>• **Enforcement Warning:** If App Check enforcement is enabled for Firebase AI Logic before the reCAPTCHA Enterprise site key is configured on the domain, cloud inference calls (`IN_CLOUD`) will be rejected with HTTP `401/403`. Keep App Check in **Unenforced (Monitoring)** mode during hackathon judging unless the production domain + reCAPTCHA Enterprise key are verified end-to-end. |
| **7** | **Single-Worker Backend Requirement** | **Documented & Enforced by Default** | **[CONFIRMED EVIDENCE]** Documented in `README.md:96-100` and `docs/ARCHITECTURE.md:18`. `_UPSTREAM_LOCK` (`open_meteo_gate.py`), `_BATCH_COORDINATION_LOCK` (`open_meteo.py`), and `SingleFlightTTLCache` instances (`_RESPONSE_CACHE`, `_HISTORY_CACHE`) are process-local Python `threading` primitives. Render's start command must run a single Uvicorn worker (`--workers 1`). |
| **8** | **Free-Tier Constraints (Render, Vercel, Open-Meteo, Turso, Firebase)** | **Mitigated by P0 Reliability Engine** | **[CONFIRMED EVIDENCE]**<br/>• **Open-Meteo Free Tier:** Non-commercial free tier enforces strict per-minute/hourly rate limits. P0 mitigations (`1` max active outbound request, `200ms` pacing, single-request 4-city batch warming, `300s` live cache TTL, `1,200s` history cache TTL, `10,800s` stale-cache fallback, `Retry-After` backoff) protect against HTTP `429` bursts.<br/>• **Render Free Tier:** Spins down after 15 minutes of inactivity (~30–50s cold-start delay on first request) and has an ephemeral filesystem (mitigated by `TursoHistoryStore` or automatic Open-Meteo historical backfill). **Demo Tip:** Ping `/api/v1/health` 60 seconds before recording the demo video and advise judges in Devpost testing notes that the Render free-tier backend may take ~30 seconds to wake on first load.<br/>• **Firebase AI Logic (Gemini Developer API):** `GoogleAIBackend()` works on the free/no-cost Gemini Developer API tier with generous rate limits for `gemini-3.5-flash-lite`. |

### 7.2 Complete Environment Variable Inventory

#### A. Frontend Environment Variables (`frontend/.env.local` & Vercel Project Settings)

| Environment Variable | Required? | Local `.env.local` Status | Production (Vercel) Value / Rule |
| :--- | :---: | :---: | :--- |
| `NEXT_PUBLIC_API_BASE_URL` | **Yes** | **Set** (`http://127.0.0.1:8000`) | Deployed Render backend HTTPS URL (no trailing slash, e.g. `https://atmosyn-api.onrender.com`) |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | **Yes** | **Set** (39 chars, redacted) | Public Firebase Web API Key for `atmosyn-31ec2` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | **Yes** | **Set** (29 chars, redacted) | `atmosyn-31ec2.firebaseapp.com` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | **Yes** | **Set** (`atmosyn-31ec2`) | `atmosyn-31ec2` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | **Yes** | **Set** (41 chars, redacted) | Public Firebase Web App ID for `atmosyn-31ec2` |
| `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` | **Recommended** | **MISSING in `.env.local`** | Score-based reCAPTCHA Enterprise site key scoped to Vercel domain + `localhost` |
| `NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN` | **Local Only** | **Set** (4 chars, `true`) | **MUST BE OMITTED / UNSET IN PRODUCTION** (localhost-only guard in `firebase.ts:135`) |
| `NEXT_PUBLIC_FIREBASE_CLOUD_GEMINI_MODEL` | **Optional** | **Set** (`gemini-3.5-flash-lite`) | `gemini-3.5-flash-lite` |

#### B. Backend Environment Variables (`backend/.env` & Render Service Settings)

| Environment Variable | Default in `config.py` | Required in Production? | Purpose & Production Value |
| :--- | :--- | :---: | :--- |
| `ATMOSYN_ENVIRONMENT` | `"development"` | **Yes** | Set to `"production"` on Render |
| `ATMOSYN_ALLOWED_ORIGINS` | `"http://localhost:3000,http://127.0.0.1:3000"` | **Yes (CRITICAL)** | Comma-separated allowed CORS origins (e.g., `https://atmosyn-ai.vercel.app,http://localhost:3000`) |
| `ATMOSYN_OPEN_METEO_CACHE_TTL_SECONDS` | `300` | Optional (Default `300`) | 5-minute live CAMS cache TTL |
| `ATMOSYN_OPEN_METEO_STALE_MAX_AGE_SECONDS` | `10800` | Optional (Default `10800`) | 3-hour stale fallback window during upstream 429/5xx errors |
| `ATMOSYN_OPEN_METEO_MIN_REQUEST_INTERVAL_MS` | `200` | Optional (Default `200`) | Minimum 200ms pacing between outbound Open-Meteo requests |
| `ATMOSYN_OPEN_METEO_MAX_RETRIES` | `2` | Optional (Default `2`) | Bounded retry count for HTTP 429 and transient 5xx |
| `ATMOSYN_OPEN_METEO_BATCH_WARM_ENABLED` | `True` | Optional (Default `true`) | Single-request 4-city batch cache warming |
| `ATMOSYN_TURSO_DATABASE_URL` | `None` | **Recommended on Render** | Turso `libsql://` or `https://` database URL for persistent historical store |
| `ATMOSYN_TURSO_AUTH_TOKEN` | `None` | **Recommended on Render** | Turso database authentication token (Secret) |
| `ATMOSYN_TURSO_TIMEOUT_SECONDS` | `8.0` | Optional (Default `8.0`) | HTTP timeout for Turso Hrana v2 pipeline requests |
| `GEMINI_API_KEY` | `None` | Optional | Legacy server-side `/api/v1/assistant/ask` key (not used by client-side Firebase AI Logic) |

---

## 8. GitHub Readiness Audit & Recommendations (Task 5)

**[CONFIRMED EVIDENCE]** We inspected the Git repository state in `C:\Projects\atmosyn-ai` without modifying any Git state, creating commits, or configuring remotes:

| Audit Area | Current State in `C:\Projects\atmosyn-ai` | Evidence | Verdict |
| :--- | :--- | :--- | :---: |
| **1. Git Repository Initialisation** | `.git/` directory exists (`git init` was previously run). | `Get-ChildItem -Force` shows `.git` (`d--h--`). | **Initialized** |
| **2. Current Branch** | `main` (`No commits yet on main`). | `git -C "C:\Projects\atmosyn-ai" status -sb` outputs `## No commits yet on main`. | **Uncommitted (`0` commits)** |
| **3. Git Remote** | **None configured.** | `git -C "C:\Projects\atmosyn-ai" remote -v` returns empty output. | **Blocker (Missing)** |
| **4. `.gitignore` Coverage** | Comprehensive (`58` lines). Properly excludes `.venv/`, `node_modules/`, `.next/`, `.env`, `.env*.local`, `backend/data/`, `*.db*`, `playwright-report/`, `test-results/`, `artifacts/`, `.agents/`, and `skills-lock.json`. | `.gitignore:1-58` | **Complete & Verified** |
| **5. Secrets Exclusion** | **Verified Safe.** `git status -uall --porcelain` confirms `frontend/.env.local` and `backend/data/atmosyn_history.db` are **ignored by Git** and do not appear in the untracked file list. Only `backend/.env.example` and `frontend/.env.example` (which contain empty placeholders for keys/tokens) are tracked candidates. | `git -C "C:\Projects\atmosyn-ai" status -uall --porcelain` | **Safe (Zero Secrets Exposed)** |
| **6. `LICENSE` File** | **Missing.** No `LICENSE` file exists in the repository root. | Root directory listing | **Blocker (Missing)** |
| **7. `README.md`** | Present (`121` lines), well-formatted, documents Firebase AI Logic, App Check, 5-section contract, single-worker Uvicorn requirement, and local test suite commands. Needs live URLs, video link, and licence note once deployed. | `README.md:1-121` | **Partially Complete** |
| **8. Source-Code Completeness** | All 53 source, test, config, and documentation files across `backend/`, `frontend/`, and `docs/` are present on disk and pass all 179 automated tests (`153` pytest + `26` Playwright), **but none are committed yet**. | `git status -uall --porcelain` | **Ready to Commit** |

### GitHub Preparation Recommendations (For Execution Upon User Approval)
1. **Add Root `LICENSE` File:** Create an OSI-approved `LICENSE` file (recommended: **MIT License**, Copyright (c) 2026 ATMOSYN Contributors) at `C:\Projects\atmosyn-ai\LICENSE`.
2. **Stage and Create Initial Clean Commit(s):** After finalizing `LICENSE` and documentation updates, run `git status` to re-verify no `.env.local` or `.db` files are staged, then commit all source files to `main`.
3. **Create Public GitHub Repository & Push:** Create a public GitHub repository (e.g., `https://github.com/<username>/atmosyn-ai`), add it as `origin`, and push branch `main`.

---

## 9. Devpost Submission Checklist & Ready-to-Use Copy (Task 6)

Below is the complete Devpost submission checklist and pre-drafted, evidence-accurate submission copy ready to paste into the `#BuildHybridAI 2026` Devpost portal once the GitHub repository, live demo URL, and YouTube video URL are published:

### 9.1 Devpost Field Checklist

| # | Devpost Field | Readiness Status | Prepared Content / Action Required |
| :-: | :--- | :---: | :--- |
| **1** | **Project Name** | **Ready** | `ATMOSYN` |
| **2** | **Tagline** *(max ~140 chars)* | **Ready** | `Environmental Intelligence. Everywhere. Autonomous 6-step environmental AI agent powered by Firebase AI Logic Hybrid Inference.` |
| **3** | **Platform Selection** | **Ready** | `Web` (`Desktop Chrome 139+ for On-Device Gemini Nano + Universal Web Browser Support via Cloud Gemini Fallback`) |
| **4** | **Problem Statement** | **Ready** | Prepared in Section 9.2 below. |
| **5** | **Solution Description** | **Ready** | Prepared in Section 9.2 below. |
| **6** | **Firebase AI Logic Explanation** | **Ready** | Prepared in Section 9.2 below (cites exact SDK calls: `getAI`, `GoogleAIBackend`, `getGenerativeModel`, `InferenceMode.PREFER_ON_DEVICE`, `model.initializeDeviceModel()`, `Schema.object`, `result.response.inferenceSource`, and `ReCaptchaEnterpriseProvider`). |
| **7** | **Features & Functionality** | **Ready** | Prepared in Section 9.2 below. |
| **8** | **Value Proposition** | **Ready** | Prepared in Section 9.2 below. |
| **9** | **Technology Stack Tags** | **Ready** | `firebase`, `firebase-ai-logic`, `firebase-app-check`, `gemini-nano`, `gemini-2.5-flash-lite`, `nextjs`, `react`, `typescript`, `tailwindcss`, `python`, `fastapi`, `sqlite`, `turso`, `open-meteo`, `playwright` |
| **10** | **Repository URL** | **Blocked on GitHub Push** | `https://github.com/<owner>/atmosyn-ai` *(To be filled after Task 5 execution)* |
| **11** | **Demonstration URL** | **Blocked on Vercel/Render Deploy** | `https://<atmosyn-deployment>.vercel.app` *(To be filled after Task 4 execution)* |
| **12** | **YouTube Video URL** | **Blocked on Video Recording** | `https://youtu.be/<video-id>` *(To be filled after recording 3-minute demo sequence)* |

---

### 9.2 Drafted Devpost Submission Narrative (Fact-Checked Against Codebase)

#### Problem Statement
Rapidly urbanizing African cities—including **Lagos**, **Abuja**, **Nairobi**, and **Accra**—experience complex air-quality episodes driven by traffic corridors, backup diesel generators, biomass burning, and seasonal Saharan Harmattan dust transport. Yet physical reference-grade roadside air sensors remain sparse, leaving citizens, families, and urban analysts with two flawed alternatives:
1. **Uncontextualized raw model numbers** that fail to distinguish regional atmospheric composition grid estimates (~45 km CAMS Global cells) from local street-level exposure or actionable time windows.
2. **Cloud-only AI chatbots** that hallucinate environmental readings, conceal data provenance, fail when connectivity fluctuates, or incur recurring cloud inference latency and token costs for routine local queries.

#### Solution Description
**ATMOSYN** (*Environmental Intelligence. Everywhere.*) is an agent-first **Environmental Intelligence Platform** built around an **Autonomous 6-Step Environmental AI Agent** and **Firebase AI Logic Hybrid Inference (`InferenceMode.PREFER_ON_DEVICE`)**.

Instead of acting as a free-form chat wrapper, ATMOSYN combines a deterministic FastAPI environmental engine (**Open-Meteo CAMS Global**, **Predictive Risk & Window Intelligence**, and **SQLite / Turso 7–30 day historical persistence**) with an autonomous browser-side agent (`environmentalAgent.ts`) that executes a verifiable 6-step workflow:
1. **`STEP 1 — UNDERSTAND`:** Classifies the user's environmental objective (`Ask ATMOSYN`, `Daily Activity Planner`, `Pollutant Education`, or `4-City Regional Comparison`), resolves spatial scope, and detects any unconnected environmental domains (weather, long-term climate, hydrology/soil, indoor sensors).
2. **`STEP 2 — PLAN`:** Selects the exact bounded FastAPI verification tools required (`3` tools for single-city analysis; `5` tools for 4-city regional comparison).
3. **`STEP 3 — GATHER`:** Sequentially executes real HTTP calls against verified FastAPI endpoints (`/api/v1/air-quality`, `/api/v1/air-quality/intelligence`, `/api/v1/air-quality/history`, `/api/v1/air-quality/history/compare`) protected by a process-wide concurrency gate, single-request 4-city batch cache warming, and bounded stale-cache fallback.
4. **`STEP 4 — ANALYSE`:** Deterministically computes the live US AQI delta against the 7-day historical mean (`currentUsAqi - hist7dAvg`), 24-hour Peak Forecast Risk, and optimal outdoor activity windows before invoking the LLM.
5. **`STEP 5 — REPORT`:** Invokes **Firebase AI Logic (`InferenceMode.PREFER_ON_DEVICE`)** to synthesize a strict 5-section JSON report on-device via **Gemini Nano** or in the cloud via **Cloud Gemini (`gemini-3.5-flash-lite`)**.
6. **`STEP 6 — EXPLAIN`:** Publishes an auditable workflow trace logging every executed tool, HTTP status, latency (`ms`), authentic `result.response.inferenceSource` (`ON_DEVICE` vs `IN_CLOUD`), missing-data disclosures, and CAMS Global spatial/temporal model boundaries.

#### How We Used Firebase AI Logic (`firebase/ai`)
ATMOSYN implements the official **Firebase AI Logic Web SDK (`firebase@12.19.0`, `firebase/ai`)** in `frontend/src/lib/firebase.ts` and `frontend/src/lib/hybridAssistant.ts`:
- **Security-First App Check Attestation (`firebase/app-check`):** `getFirebaseAIClient()` initializes `initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true })` (with localhost-only `self.FIREBASE_APPCHECK_DEBUG_TOKEN` support in development) strictly **before** calling `getAI(app, { backend: new GoogleAIBackend() })`.Zero private server keys (`GEMINI_API_KEY`) are ever exposed to the browser.
- **Hybrid Model Configuration (`InferenceMode.PREFER_ON_DEVICE`):** `getHybridGenerativeModel()` configures `getGenerativeModel(ai, { mode: InferenceMode.PREFER_ON_DEVICE, inCloudParams, onDeviceParams })`. Both `inCloudParams.generationConfig.responseSchema` and `onDeviceParams.promptOptions.responseConstraint` enforce the identical `FIVE_SECTION_RESPONSE_SCHEMA` built with `Schema.object()` from `firebase/ai`.
- **Official Device-Model Lifecycle (`model.initializeDeviceModel()`):** ATMOSYN uses `await model.initializeDeviceModel(onDownloadProgress)` exclusively from user-triggered interactions (`Initialize Local Gemini Nano` and `Generate Insights`) to prepare local Gemini Nano weights and stream download percentage (`0%–100%`) to an accessible progress bar—never calling `window.LanguageModel.create()` manually outside Firebase AI Logic.
- **Resilient Cloud Fallback & Honest Provenance:** Every completed response reads `result.response.inferenceSource` directly from the Firebase AI Logic SDK response and renders an explicit **`ON_DEVICE`** or **`IN_CLOUD`** badge alongside inference latency (`ms`). If on-device Gemini Nano is unsupported by the browser or if a multi-city prompt exceeds local on-device token limits, ATMOSYN automatically routes to Cloud Gemini (`gemini-3.5-flash-lite`).

#### Key Features & Value Proposition
- **Zero-Hallucination Grounding & Scope Boundaries:** Enforces a 5-section structured response contract (`Verified Provider Data`, `Future Forecast Context`, `AI Interpretation`, `Non-Medical Health Guidance`, `Model Limitations Notice`) and refuses to fabricate readings for planned domains (`Weather`, `Climate Intelligence`).
- **Deterministic Predictive Risk & Activity Planner:** Evaluates 24-hour forecast horizons for contiguous elevated-risk windows (`US AQI ≥ 101`), single-hour spikes, favorable outdoor activity windows, and ordinary-least-squares (OLS) pollutant trend slopes.
- **Multi-City African Observatory:** Synchronizes live CAMS telemetry, interactive Leaflet spatial mapping, and 7/14/30-day historical trends across **Lagos**, **Abuja**, **Nairobi**, and **Accra** with dual SQLite WAL + Turso (`libSQL`) persistence.
- **Hardware-Agnostic Hybrid Accessibility:** Users on Desktop Chrome 139+ with Gemini Nano enjoy zero-cost, privacy-preserving local inference (`ON_DEVICE`), while mobile and standard browser users receive the exact same 5-section grounded intelligence via automatic Cloud Gemini fallback (`IN_CLOUD`).

---

## 10. Outstanding Blockers Summary

**[CONFIRMED EVIDENCE]** The table below consolidates every remaining blocker standing between ATMOSYN's current local state and a compliant `#BuildHybridAI 2026` submission before **November 30, 2026, 11:00 PM WAT**:

| Blocker ID | Severity | Blocker Description | Type |
| :---: | :---: | :--- | :---: |
| **`B-01`** | **CRITICAL** | **No Open-Source `LICENSE` file** exists in `C:\Projects\atmosyn-ai`. Required by hackathon open-source repository rules. | Repository File |
| **`B-02`** | **CRITICAL** | **Git repository has 0 commits and no GitHub remote.** All 53 project files in `C:\Projects\atmosyn-ai` are untracked (`??`), and `git remote -v` is empty. | Git / GitHub |
| **`B-03`** | **CRITICAL** | **No public deployment URLs (Vercel Frontend + Render Backend)** are live or linked in `README.md`. Judges require a working public URL. | Cloud Deployment |
| **`B-04`** | **CRITICAL** | **No 3-minute demonstration video** has been recorded, uploaded to YouTube/Vimeo, or linked in `README.md` and Devpost. | Media / Devpost |
| **`B-05`** | **HIGH** | **`NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is unset in `frontend/.env.local`.** Because `firebase.ts:253` guards `initializeAppCheck()` behind `if (recaptchaSiteKey)`, App Check does not initialize at runtime until a reCAPTCHA Enterprise site key is supplied. | Firebase Config |
| **`B-06`** | **HIGH** | **On-Device Gemini Nano Prompt Context Size (`hybridAssistant.ts:412-525`).** Embedding 12 raw forecast objects + full JSON context in `buildSingleTurnGroundedPrompt()` risks hitting Chrome Gemini Nano's local context-size limit on physical hardware and falling back to `IN_CLOUD`. | Code / Hybrid UX |
| **`B-07`** | **MEDIUM** | **Documentation Completeness (`README.md` & `docs/ARCHITECTURE.md`).** `docs/ARCHITECTURE.md` is an 18-line stub, and `README.md` needs the live demo URL, video URL, MIT license reference, and `ATMOSYN_TURSO_*` env var documentation. | Documentation |

---

## 11. Prioritised Implementation Plan (P1 Execution Roadmap)

Upon your review and authorization, we recommend executing the remaining P1 submission tasks in four ordered stages:

### Stage 1 — Repository Packaging & Documentation Completion (In-Repo)
1. **Create Root `LICENSE` File (`B-01`):** Add a standard OSI-approved **MIT License** at `C:\Projects\atmosyn-ai\LICENSE`.
2. **Expand `docs/ARCHITECTURE.md` & Polish `README.md` (`B-07`):**
   - Expand `docs/ARCHITECTURE.md` from its 18-line stub into a complete technical reference with a Mermaid system topology & 6-step agent sequence diagram, Firebase AI Logic lifecycle details, Open-Meteo request gate / single-worker concurrency architecture, and SQLite/Turso persistence specification.
   - Update `README.md` to include the Autonomous 6-Step Agent overview, the `ATMOSYN_TURSO_*` environment variables table rows, placeholders/links for the Public Demo URL and Demo Video, and the MIT License section.
3. **(Optional / If Authorized) Compact On-Device Prompt Mode (`B-06`):**
   - If you authorize a targeted P1 code enhancement in `frontend/src/lib/hybridAssistant.ts`, add a compact prompt representation when `localModelAvailability === "available"` (passing the pre-computed `forecast_summary`, `deterministic_predictive_intelligence`, and `historical_7d_baseline` summary metrics without dumping all 12 raw hourly forecast rows) so physical Desktop Chrome Gemini Nano (`ON_DEVICE`) reliably stays within its local token window.

### Stage 2 — Git Commit & Public GitHub Publication (`B-02`)
1. Verify `git status --ignored` to confirm `frontend/.env.local` and `backend/data/atmosyn_history.db` remain excluded.
2. Stage all repository files (`git add .`) and create the initial release commit on `main`.
3. Create/connect the public GitHub repository remote and push `main`.

### Stage 3 — Public Cloud Deployment & Firebase Verification (`B-03`, `B-05`)
1. **Backend on Render (Free Tier Web Service):**
   - Deploy `backend/` with start command `uvicorn app.main:app --host 0.0.0.0 --port $PORT --workers 1`.
   - Set `ATMOSYN_ENVIRONMENT=production`, `ATMOSYN_ALLOWED_ORIGINS=https://<vercel-domain>,http://localhost:3000`, and optional `ATMOSYN_TURSO_DATABASE_URL` + `ATMOSYN_TURSO_AUTH_TOKEN`.
   - Verify `GET https://<render-service>.onrender.com/api/v1/health` returns HTTP `200`.
2. **Firebase Console & App Check (`atmosyn-31ec2`):**
   - Provision a score-based reCAPTCHA Enterprise site key for `localhost` and `<vercel-domain>`, register it in Firebase App Check, and keep App Check enforcement in **Unenforced (Monitoring)** mode during judging so judges never hit domain-attestation blocks.
3. **Frontend on Vercel:**
   - Deploy `frontend/` with `NEXT_PUBLIC_API_BASE_URL=https://<render-service>.onrender.com`, `NEXT_PUBLIC_FIREBASE_*` keys, and `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`.
   - Update `README.md` with the final live Vercel and Render URLs and push to GitHub.

### Stage 4 — 3-Minute Demo Video Recording & Devpost Submission (`B-04`)
1. Warm the Render backend (`GET /api/v1/health`) and record the 6-scene, $\le 3:00$ demonstration video outlined in **Section 6.2**.
2. Upload the video to YouTube (Public or Unlisted) and add the link to `README.md` and Devpost.
3. Paste the prepared copy from **Section 9.2** into Devpost, attach screenshots from `artifacts/screenshots/`, verify all public links in an incognito browser window, and submit before **November 30, 2026, 11:00 PM WAT**.

---

## 12. Estimated Time Required for Each Remaining Task

| Stage | Task ID & Description | Owner | Estimated Time |
| :---: | :--- | :---: | :---: |
| **Stage 1** | **1.1** Create root `LICENSE` (MIT) file | Agent | **5 mins** |
| **Stage 1** | **1.2** Expand `docs/ARCHITECTURE.md` & update `README.md` submission sections | Agent | **25 mins** |
| **Stage 1** | **1.3** *(Optional)* Compact on-device Gemini Nano prompt optimization + regression test run | Agent | **25 mins** |
| **Stage 2** | **2.1** Verify `.gitignore` secret exclusion, create initial Git commit, and push to public GitHub repository | Agent / User | **15 mins** |
| **Stage 3** | **3.1** Provision reCAPTCHA Enterprise site key & verify Firebase AI Logic Console settings (`atmosyn-31ec2`) | User | **20 mins** |
| **Stage 3** | **3.2** Deploy FastAPI backend (`--workers 1`) to Render Free Tier (+ optional Turso DB credentials) & verify `/api/v1/health` | User | **30 mins** |
| **Stage 3** | **3.3** Deploy Next.js frontend to Vercel, update `ATMOSYN_ALLOWED_ORIGINS` on Render, and verify live hybrid AI flow | User | **25 mins** |
| **Stage 4** | **4.1** Record & upload $\le 3:00$ YouTube demonstration video following Section 6.2 script | User | **60 mins** |
| **Stage 4** | **4.2** Update `README.md` with final Demo + YouTube URLs, push final commit, and submit Devpost form (Section 9) | Agent / User | **25 mins** |
| **Total** | **End-to-End Remaining Time to Complete Submission** | — | **~3 hours 50 mins** *(well within the ~37-hour window before Nov 30, 11:00 PM WAT)* |



---

## 13. Stage 1 Execution & Local Live Verification Log (November 29, 2026 — 16:30 WAT)

### 13.1 Files Created or Updated (Stage 1)
- **Created:** `C:\Projects\atmosyn-ai\LICENSE` (Standard MIT License, `Copyright (c) 2026 ATMOSYN contributors`).
- **Updated:** `C:\Projects\atmosyn-ai\README.md` (Full project overview, features, tech stack, architecture summary, Firebase AI Logic & hardware disclosure, installation/setup, redacted env var reference including `ATMOSYN_TURSO_*`, local startup, verified test results, limitations, MIT licence reference, and placeholders for public demo/video/GitHub URLs).
- **Updated:** `C:\Projects\atmosyn-ai\docs\ARCHITECTURE.md` (Expanded with Mermaid topology & 6-step agent sequence diagrams, frontend/backend modules, data flow, API endpoints, Firebase AI Logic + App Check details, SQLite/Turso persistence, P0 reliability controls, and clearly labeled proposed future deployment topology).
- **Updated:** `C:\Projects\atmosyn-ai\docs\ATMOSYN_P1_SUBMISSION_READINESS.md` (Updated compliance matrix and added this Stage 1 live verification log).
- **Zero application source files modified; `C:\Projects\airwise-ai` untouched.**

### 13.2 Local Startup Commands & Service Status
- **Backend (Running — Single Uvicorn Worker):**
  - Command: `cd C:\Projects\atmosyn-ai\backend; .\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000`
  - URL: `http://127.0.0.1:8000`
  - Health Endpoint (`GET http://127.0.0.1:8000/api/v1/health`): **HTTP 200** — `status: "ok"`, `service: "ATMOSYN API"`, `version: "1.0.0"`, `provider_name: "Open-Meteo (CAMS Global)"`, `history_store_status: "ok"`, `supported_locations_count: 4`.
- **Frontend (Running — Next.js 16.4.6 Dev Server):**
  - Command: `cd C:\Projects\atmosyn-ai\frontend; npm.cmd run dev`
  - Local Browser URL: **`http://localhost:3000`**
  - HTTP Status: **HTTP 200**, `0` browser console errors, `0` uncaught page errors.

### 13.3 Live UI Verification Results (`http://localhost:3000` + Live `http://127.0.0.1:8000`)

| Feature Checked | Verified Status | Confirmed Live Evidence |
| :--- | :---: | :--- |
| **ATMOSYN Dashboard Render** | **Passed** | HTTP `200`, rendered `Lagos, Nigeria Air Quality Dashboard`, `#section-home`, `#section-summary`, `0` console/page errors. |
| **Live Environmental Data (Lagos)** | **Passed** | Loaded live Open-Meteo CAMS Global telemetry: `US AQI 74 (Moderate)`, `Model Observation: 2026-11-29T16:00 (GMT+1)`, and all 5 pollutant cards (`PM2.5`, `PM10`, `NO2`, `O3`, `SO2`). |
| **Location Selector** | **Passed** | Switched dropdown from `lagos-ng` to `abuja-ng`; heading and dashboard state updated cleanly to `Abuja, Nigeria Air Quality Dashboard`. |
| **Predictive Intelligence (`#section-intelligence`)** | **Passed** | Loaded `Data Quality: High (100%)` with deterministic 24-hour Peak Forecast Risk and activity planner for live CAMS forecast. |
| **Historical Analysis (`#section-history`)** | **Passed** | Loaded `HISTORICAL PROVIDER DATA — MODEL-BASED ESTIMATE` with 7-day historical trends. |
| **Multi-City Comparison** | **Passed** | Verified all 4 canonical cities (`Lagos`, `Abuja`, `Nairobi`, `Accra`) rendered in the multi-city historical comparison view. |
| **AI Assistant Interface (`#section-assistant`)** | **Passed** | Rendered all three runtime pills accurately:<br/>• `Hybrid AI Ready (PREFER_ON_DEVICE • Cloud: gemini-3.5-flash-lite)`<br/>• `Gemini Nano: Downloadable`<br/>• `App Check: Dev Debug Token Active` |
| **6-Step Autonomous Agent Workflow** | **Passed** | Submitted `"Is the air quality safe for outdoor exercise in Abuja right now?"`. Completed all 6 steps (`STEP 1 — UNDERSTAND` through `STEP 6 — EXPLAIN`) in `4871 ms` with `3/3 Verification Tools Succeeded` and live 7-day baseline delta calculation. |
| **Hybrid Inference Honest Source Reporting** | **Passed (Live Cloud)** | Executed real **Firebase AI Logic (`GoogleAIBackend`)** call to `gemini-3.5-flash-lite` and rendered the authentic **`IN_CLOUD`** badge (`4367 ms` inference latency) with a valid 5-section structured report. |

### 13.4 Features Not Verified Locally / Remaining Configuration Requirements
1. **Physical On-Device Gemini Nano (`ON_DEVICE`) Execution:** Not yet verified on physical Desktop Chrome 139+ hardware with Gemini Nano weights downloaded (Playwright's headless Chromium reported `Gemini Nano: Downloadable` and fell back cleanly to live Cloud Gemini `IN_CLOUD`).
2. **Firebase App Check Production Attestation (`NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`):** Currently unset in `frontend/.env.local`. Live `IN_CLOUD` inference succeeded because Firebase App Check is not currently enforcing tokens on `atmosyn-31ec2`, but for production deployment a score-based reCAPTCHA Enterprise site key must be configured in `frontend/.env.local` and Vercel environment settings.
3. **Remaining Submission Milestones (Stages 2–4):**
   - Stage 2: Initial Git commit and push to a public GitHub repository.
   - Stage 3: Deploy backend to Render (`--workers 1`, `ATMOSYN_ALLOWED_ORIGINS` set to Vercel URL, optional Turso credentials) and frontend to Vercel (`NEXT_PUBLIC_API_BASE_URL` + `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY`).
   - Stage 4: Record $\le 3$-minute YouTube demo video, populate live URLs in `README.md`, and submit on Devpost before **November 30, 2026, 11:00 PM WAT**.


---

## 14. Post-Redesign & Final Delivery Reconciliation (November 30, 2026)

Since the initial P1 audit, the following items have been **completed and verified**:
- **Resolved `B-01` (MIT Licence):** `C:\Projects\atmosyn-ai\LICENSE` created (`Copyright (c) 2026 ATMOSYN contributors`).
- **Resolved `B-07` (Documentation Completeness):** `README.md` and `docs/ARCHITECTURE.md` fully synchronized with the 7-workspace UI redesign, STEP 5 timeout/cancellation fix, and final test results.
- **Completed Major UI/UX Redesign (`docs/ATMOSYN_UI_REDESIGN_REPORT.md`):** Replaced the AIRWISE-style sidebar and stacked layout with the Deep-Violet/Arctic-Cyan 7-workspace Geospatial Command Shell (`Global Intelligence`, `AI Mission Control`, `Environmental Signals`, `Predictive Intelligence`, `Historical Intelligence`, `City Intelligence`, `Intelligence Reports`).
- **Completed STEP 5 Autonomous Investigation Hang Fix (`docs/ATMOSYN_STEP5_FIX_REPORT.md`):** Removed unconditional `await model.initializeDeviceModel()` from report generation, enforced 25-second bounded timeouts + `AbortSignal` + `Cancel Investigation`, and fixed React 18 StrictMode cross-workspace mission handoff.
- **Verified Latest Automated & Live Test Baseline:** `153/153` backend `pytest` passing, `0` TypeScript errors, clean `next build --webpack`, `20/20` Playwright E2E + responsive + WCAG 2.1 A/AA passing, live 4-city (`5/5` tools, `IN_CLOUD`, `3727 ms`) and single-city (`3/3` tools, `IN_CLOUD`, `2901 ms`) investigations verified, and 10 final screenshots captured in `artifacts/screenshots/final/`.

**Remaining External Submission Blockers (Pending Explicit User Approval):**
1. **`B-02`:** Git commit and push to a public GitHub repository (`atmosyn-ai`).
2. **`B-03` & `B-05`:** Cloud deployment to Render (`--workers 1`) + Vercel, CORS update, and production `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` configuration.
3. **`B-04`:** Recording and uploading the $\le 3$-minute YouTube demo video (script ready in `docs/ATMOSYN_FINAL_DELIVERY_READINESS.md`) and submitting on Devpost before **November 30, 2026, 11:00 PM WAT**.
