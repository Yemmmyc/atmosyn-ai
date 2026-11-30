# ATMOSYN — STEP 5 Autonomous Investigation Hang Fix Report

- **Project:** ATMOSYN (*Environmental Intelligence. Everywhere.*)
- **Workspace:** `C:\Projects\atmosyn-ai`
- **Date:** November 30, 2026
- **Backend Modifications:** None (`0` backend files modified)
- **AIRWISE Repository:** Verified untouched (`git -C "C:\Projects\airwise-ai" status -sb` clean)

---

## 1. Root Cause Summary

In `frontend/src/lib/hybridAssistant.ts`, `generateHybridEnvironmentalInsights()` unconditionally awaited `await model.initializeDeviceModel(...)` during every `STEP 5 — REPORT` submission with no timeout, no `AbortSignal`, and no `try/catch`.

Inside `@firebase/ai` (`v12.19.0`, `index.esm.js:3174-3191`), `initializeDeviceModel()` calls `downloadIfAvailable()` and awaits `this.chromeAdapter.downloadPromise`. When Chrome reports `Gemini Nano` as `"downloadable"` or `"downloading"`, `window.LanguageModel.create()` can block indefinitely waiting for a multi-gigabyte model download or stalled Chrome component updater—preventing execution from ever reaching `model.generateContent()` and blocking `InferenceMode.PREFER_ON_DEVICE`'s natural fallback to Cloud Gemini.

Additionally, `model.generateContent()` and `cloudFallbackModel.generateContent()` were awaited without bounded timeouts or `AbortSignal` wiring, meaning a hung on-device or cloud inference promise could keep `STEP 5 — REPORT` in `RUNNING` indefinitely.

---

## 2. Implementation Changes

### A. `frontend/src/lib/hybridAssistant.ts`
1. **Removed Unconditional `model.initializeDeviceModel()` from `generateHybridEnvironmentalInsights()`:**
   - Preserved `initializeLocalGeminiNanoModel()` as the explicit user-triggered local Gemini Nano initialization lifecycle (`Initialize Local Gemini Nano` button in `AssistantPanel.tsx`).
   - Allowed `InferenceMode.PREFER_ON_DEVICE` to route immediately to on-device Gemini Nano when `availability === "available"`, or fall back naturally to Cloud Gemini (`gemini-3.5-flash-lite`) when `"downloadable"`, `"downloading"`, `"unavailable"`, or `"unsupported"`.
2. **Bounded 25-Second Timeouts & `AbortSignal` Enforcement (`raceWithTimeoutAndAbort`):**
   - Enforced `DEFAULT_ON_DEVICE_TIMEOUT_MS = 25_000` and `DEFAULT_CLOUD_TIMEOUT_MS = 25_000` (with test-only override hook `window.__ATMOSYN_INFERENCE_TIMEOUT_MS__` for deterministic E2E timeout tests).
   - Wired `signal?: AbortSignal` across backend fetches, primary `PREFER_ON_DEVICE` inference, and `ONLY_IN_CLOUD` fallback.
   - Distinguished explicit user cancellation (`AbortError`) from inference timeouts (`InferenceTimeoutError`): explicit user cancellation immediately aborts and **never** triggers cloud fallback.
   - If an available on-device Gemini Nano attempt times out, automatically falls back to `cloudFallbackModel.generateContent(...)` with its own 25-second bound.
   - If cloud inference times out, throws a structured `HybridAssistantError` (`code: "hybrid_inference_timeout"`) with an actionable message.
3. **Preserved Honest Provenance & 5-Section Contract:**
   - `normalizeInferenceSource(result.response.inferenceSource)` continues to report authentic `ON_DEVICE` or `IN_CLOUD` directly from the Firebase AI Logic SDK response, and `parseFiveSectionJson()` continues to enforce all five required sections.

### B. `frontend/src/lib/environmentalAgent.ts`
- Added an explicit `if (signal?.aborted)` guard immediately prior to entering `STEP 5 — REPORT` so canceled investigations terminate cleanly without invoking inference.

### C. `frontend/src/components/AssistantPanel.tsx`
- Added a **Cancel Investigation** button (`data-testid="cancel-investigation-btn"`) inside the active 6-step progress panel (`agent-live-progress`).
- Added `handleCancelInvestigation()` to abort `abortRef.current`, clear `isSubmitting` / `liveSteps` / `liveTools`, and show a non-error cancellation notice (`data-testid="investigation-canceled-notice"`).
- Hardened `submitQuestion()` so stale `onStepProgress` callbacks or `finally` blocks from a superseded request never overwrite newer state, and `isSubmitting` is always cleared on success, error, timeout, or cancellation.
- Mapped `hybrid_inference_timeout` to the explicit alert title `"Hybrid Inference Timed Out"`.

### D. `frontend/src/components/DashboardClient.tsx`
- Updated the active workspace navigation tab fill on line 422 from `bg-[#8057E8]` to `bg-[#6D42D8]` to maintain `>6:1` WCAG 2.1 AA contrast against `#F3F1FA`.

### E. `frontend/e2e/intelligence-and-assistant.spec.ts`
Added 4 targeted Playwright E2E regression tests:
1. **Downloadable Gemini Nano Does Not Block `STEP 5`:** Verifies that even when `window.LanguageModel.create()` hangs forever, submitting an investigation while `Gemini Nano` is `Downloadable` completes promptly via `IN_CLOUD` fallback with a full 6-step trace.
2. **On-Device Timeout Falls Back to `IN_CLOUD`:** Simulates a never-resolving on-device `session.prompt()` and verifies clean timeout + automatic fallback to `IN_CLOUD`.
3. **Cloud Inference Timeout Fails Gracefully:** Holds Firebase AI Logic cloud endpoints open past timeout and verifies `"Hybrid Inference Timed Out"` alert banner renders, `isSubmitting` clears, and zero false reports are emitted.
4. **User Cancellation Stops Investigation Without Cloud Fallback:** Clicks `Cancel Investigation` during a hanging on-device prompt and verifies `investigation-canceled-notice` renders, `isSubmitting` clears, zero error banners or false reports appear, and `0` cloud fallback calls are made.

---

## 3. Verification Results

| Verification Suite | Command / Target | Result |
| :--- | :--- | :---: |
| **Frontend TypeScript Check** | `npx.cmd tsc --noEmit` | **Passed** (`0` errors) |
| **Frontend Production Build** | `npm.cmd run build` | **Passed** (Next.js 16.4.6 webpack build & static prerender succeeded) |
| **Playwright Full E2E + Responsive + WCAG 2.1 A/AA Suite** | `npx.cmd playwright test --workers=2` | **20 / 20 Passed** (`0` failures, `0` axe-core violations; re-verified after final readability polish) |
| **Backend Pytest Regression Suite** | `.\.venv\Scripts\python.exe -m pytest -v` | **153 / 153 Passed** (`0` backend files modified) |
| **Live End-to-End Investigations** | `http://localhost:3000` + `http://127.0.0.1:8000` | **Passed** — With browser reporting `Gemini Nano: Downloadable`, single-city (`3/3` tools, `IN_CLOUD`, `2901 ms`) and 4-city (`5/5` tools, `IN_CLOUD`, `3727 ms`) investigations completed cleanly with `0` console/page errors |
| **AIRWISE Read-Only Check** | `git -C "C:\Projects\airwise-ai" status -sb` | **Verified Clean** |

