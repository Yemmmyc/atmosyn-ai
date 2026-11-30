"use client";

/**
 * Client-side Firebase singleton for ATMOSYN (#BuildHybridAI 2026).
 *
 * Responsibilities:
 * 1. Initializes Firebase App from NEXT_PUBLIC_FIREBASE_* environment variables.
 * 2. On localhost development only (NODE_ENV !== "production"), configures
 *    `self.FIREBASE_APPCHECK_DEBUG_TOKEN` from NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN
 *    strictly BEFORE calling `initializeAppCheck()`.
 * 3. Initializes Firebase App Check exclusively with `ReCaptchaEnterpriseProvider`
 *    when `NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY` is configured — never using fake
 *    reCAPTCHA site keys or CustomProvider mock tokens.
 * 4. Initializes Firebase AI Logic with `GoogleAIBackend` (Gemini Developer API).
 *
 * Security invariants:
 * - Zero hardcoded API keys, debug tokens, or secrets.
 * - Debug tokens are never active in production builds.
 * - Never exposes or uses server-side GEMINI_API_KEY in the browser.
 */

import {
  getApp,
  getApps,
  initializeApp,
  type FirebaseApp,
  type FirebaseOptions,
} from "firebase/app";
import { getAI, GoogleAIBackend, type AI } from "firebase/ai";
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
  type AppCheck,
} from "firebase/app-check";

export type AppCheckInitStatus =
  | "initialized"
  | "debug_enabled"
  | "not_configured"
  | "error";

export interface RuntimeFirebaseConfigOverride {
  apiKey?: string;
  authDomain?: string;
  projectId?: string;
  appId?: string;
  recaptchaEnterpriseSiteKey?: string;
  appCheckDebugToken?: boolean | string;
}

declare global {
  interface Window {
    __ATMOSYN_FIREBASE_CONFIG__?: RuntimeFirebaseConfigOverride;
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
  }
}

export interface FirebaseClientBundle {
  app: FirebaseApp;
  appCheck: AppCheck | null;
  ai: AI;
  appCheckStatus: AppCheckInitStatus;
  cloudModelName: string;
}

export interface FirebaseReadinessSummary {
  configured: boolean;
  appCheckStatus: AppCheckInitStatus;
  cloudModelName: string;
  missingKeys: string[];
  message: string;
}

export const DEFAULT_CLOUD_GEMINI_MODEL = "gemini-3.5-flash-lite";

let cachedBundle: FirebaseClientBundle | null = null;
let cachedAppCheckStatus: AppCheckInitStatus = "not_configured";
let cachedInitError: string | null = null;

function isLocalhostEnvironment(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  const host = window.location.hostname;
  return host === "localhost" || host === "127.0.0.1";
}

function resolveFirebaseConfig(): {
  options: FirebaseOptions;
  recaptchaSiteKey: string;
  debugToken: boolean | string | undefined;
  cloudModelName: string;
  missingKeys: string[];
} {
  const runtimeOverride =
    typeof window !== "undefined" ? window.__ATMOSYN_FIREBASE_CONFIG__ : undefined;

  const apiKey = (
    runtimeOverride?.apiKey ??
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY ??
    ""
  ).trim();
  const authDomain = (
    runtimeOverride?.authDomain ??
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN ??
    ""
  ).trim();
  const projectId = (
    runtimeOverride?.projectId ??
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ??
    ""
  ).trim();
  const appId = (
    runtimeOverride?.appId ??
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID ??
    ""
  ).trim();
  const recaptchaSiteKey = (
    runtimeOverride?.recaptchaEnterpriseSiteKey ??
    process.env.NEXT_PUBLIC_RECAPTCHA_ENTERPRISE_SITE_KEY ??
    ""
  ).trim();

  const cloudModelName =
    (process.env.NEXT_PUBLIC_FIREBASE_CLOUD_GEMINI_MODEL ?? "").trim() ||
    DEFAULT_CLOUD_GEMINI_MODEL;

  const rawDebugEnv = (
    process.env.NEXT_PUBLIC_FIREBASE_APPCHECK_DEBUG_TOKEN ?? ""
  ).trim();

  // Official Firebase App Check debug token configuration is strictly restricted to localhost.
  // It is never enabled on non-localhost production origins.
  let debugToken: boolean | string | undefined;
  if (isLocalhostEnvironment()) {
    if (runtimeOverride?.appCheckDebugToken !== undefined) {
      debugToken = runtimeOverride.appCheckDebugToken;
    } else if (rawDebugEnv && rawDebugEnv.toLowerCase() !== "false") {
      debugToken = rawDebugEnv.toLowerCase() === "true" ? true : rawDebugEnv;
    }
  }

  const missingKeys: string[] = [];
  if (!apiKey) missingKeys.push("NEXT_PUBLIC_FIREBASE_API_KEY");
  if (!projectId) missingKeys.push("NEXT_PUBLIC_FIREBASE_PROJECT_ID");
  if (!appId) missingKeys.push("NEXT_PUBLIC_FIREBASE_APP_ID");

  return {
    options: {
      apiKey: apiKey || undefined,
      authDomain: authDomain || undefined,
      projectId: projectId || undefined,
      appId: appId || undefined,
    },
    recaptchaSiteKey,
    debugToken,
    cloudModelName,
    missingKeys,
  };
}

/**
 * Inspect Firebase client configuration & App Check status without throwing.
 */
export function getFirebaseReadinessSummary(): FirebaseReadinessSummary {
  const { recaptchaSiteKey, debugToken, cloudModelName, missingKeys } =
    resolveFirebaseConfig();

  if (missingKeys.length > 0) {
    return {
      configured: false,
      appCheckStatus: "not_configured",
      cloudModelName,
      missingKeys,
      message: `Firebase AI Logic is not configured (${missingKeys.join(", ")} missing). Configure Firebase Web SDK variables in frontend/.env.local to enable Hybrid Inference.`,
    };
  }

  let appCheckStatus: AppCheckInitStatus = cachedAppCheckStatus;
  if (!cachedBundle) {
    if (cachedInitError) {
      appCheckStatus = "error";
    } else if (recaptchaSiteKey) {
      appCheckStatus = debugToken ? "debug_enabled" : "initialized";
    } else if (isLocalhostEnvironment() && debugToken) {
      appCheckStatus = "debug_enabled";
    } else {
      appCheckStatus = "not_configured";
    }
  }

  return {
    configured: true,
    appCheckStatus,
    cloudModelName,
    missingKeys: [],
    message: `Firebase AI Logic ready (InferenceMode.PREFER_ON_DEVICE • Cloud fallback: ${cloudModelName}).`,
  };
}

/**
 * Reset cached singleton instances (used when runtime configuration changes).
 */
export function resetFirebaseClientSingleton(): void {
  cachedBundle = null;
  cachedAppCheckStatus = "not_configured";
  cachedInitError = null;
}

/**
 * Initialize and return the client-side Firebase App, App Check, and Firebase AI Logic singleton.
 * Ensures App Check (`ReCaptchaEnterpriseProvider`) is initialized strictly BEFORE `getAI()` is called.
 */
export function getFirebaseAIClient(): FirebaseClientBundle {
  if (typeof window === "undefined") {
    throw new Error(
      "Firebase AI Logic Web SDK must only be initialized in a browser environment."
    );
  }

  if (cachedBundle) {
    return cachedBundle;
  }

  const {
    options,
    recaptchaSiteKey,
    debugToken,
    cloudModelName,
    missingKeys,
  } = resolveFirebaseConfig();

  if (missingKeys.length > 0) {
    throw new Error(
      `Firebase AI Logic cannot initialize because required configuration is missing: ${missingKeys.join(", ")}.`
    );
  }

  // 1. Initialize or retrieve singleton FirebaseApp
  const app: FirebaseApp =
    getApps().length > 0 ? getApp() : initializeApp(options);

  // 2. Configure official localhost App Check Debug Provider and initialize App Check BEFORE getAI()
  // Never uses a fake site key or CustomProvider mock tokens.
  let appCheck: AppCheck | null = null;
  let appCheckStatus: AppCheckInitStatus = "not_configured";

  if (isLocalhostEnvironment() && debugToken !== undefined && debugToken !== false) {
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
    appCheckStatus = "debug_enabled";
  }

  if (recaptchaSiteKey) {
    try {
      appCheck = initializeAppCheck(app, {
        provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
        isTokenAutoRefreshEnabled: true,
      });
      appCheckStatus =
        isLocalhostEnvironment() && debugToken ? "debug_enabled" : "initialized";
    } catch (err) {
      cachedInitError =
        err instanceof Error ? err.message : "Failed to initialize Firebase App Check.";
      appCheckStatus = "error";
    }
  }

  cachedAppCheckStatus = appCheckStatus;

  // 3. Initialize Firebase AI Logic with GoogleAIBackend (Gemini Developer API)
  const ai: AI = getAI(app, {
    backend: new GoogleAIBackend(),
  });

  cachedBundle = {
    app,
    appCheck,
    ai,
    appCheckStatus,
    cloudModelName,
  };

  return cachedBundle;
}
