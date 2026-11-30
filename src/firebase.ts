import { initializeApp } from "firebase/app";
import { initializeAppCheck, ReCaptchaEnterpriseProvider, type AppCheck } from "firebase/app-check";
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
} from "firebase/ai";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID,
};

export const app = initializeApp(firebaseConfig);

// Enable App Check debug token in local development so localhost requests can be authorized
// in Firebase Console -> App Check -> Apps -> Manage debug tokens.
if (import.meta.env.DEV && typeof globalThis !== "undefined") {
  (globalThis as unknown as { FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string }).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
}

const recaptchaSiteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY || "";

export let appCheck: AppCheck | null = null;
if (recaptchaSiteKey && typeof window !== "undefined") {
  try {
    appCheck = initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(recaptchaSiteKey),
      isTokenAutoRefreshEnabled: true,
    });
  } catch (err) {
    console.warn("App Check init bypassed:", err);
  }
}

/**
 * ============================================================================
 * #BuildHybridAI 2026 Hackathon — Firebase AI Logic Hybrid Inference Pipeline
 * ============================================================================
 * MedPulse utilizes Firebase AI Logic (firebase/ai) to implement a dual-engine
 * hybrid AI architecture:
 * 
 * 1. CLOUD COMPILATION (InferenceMode.ONLY_IN_CLOUD):
 *    Large 40-100+ page medical lecture PDFs require heavy batching and strict
 *    structured JSON schemas. We route this stage strictly through Cloud AI
 *    (gemini-3.5-flash-lite) with `responseMimeType: "application/json"`.
 * 
 * 2. ON-DEVICE GROUNDED RECALL (InferenceMode.PREFER_ON_DEVICE):
 *    Active student study (grounded Q&A, active recall viva quizzes) runs
 *    directly inside the student's browser sandbox using Chrome's Built-in
 *    Gemini Nano via the Prompt API. This delivers zero latency, zero cellular
 *    data costs, and 100% data privacy for students in hospital basements or
 *    transit with no network connectivity.
 *    If Gemini Nano is unavailable or un-downloaded, the model automatically
 *    and seamlessly routes requests through Cloud AI fallback.
 * ============================================================================
 */
export const ai = getAI(app, { backend: new GoogleAIBackend() });

/**
 * Cloud Slide Compiler Model
 * Mode: InferenceMode.ONLY_IN_CLOUD
 * Model: gemini-3.5-flash-lite
 * Purpose: Batched synthesis of PDF slides into structured medical knowledge chunks.
 */
export const cloudCompilerModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_IN_CLOUD,
  inCloudParams: {
    model: "gemini-3.5-flash-lite",
    generationConfig: {
      responseMimeType: "application/json",
    },
  },
});

/**
 * Hybrid Grounded Study Model
 * Mode: InferenceMode.PREFER_ON_DEVICE
 * Local Engine: Chrome Built-in AI (Gemini Nano via Prompt API)
 * Cloud Fallback: gemini-3.5-flash-lite
 * Purpose: Real-time, streaming grounded Q&A and Viva practice grading.
 */
export const hybridStudyModel = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: {
    model: "gemini-3.5-flash-lite",
  },
});

export { InferenceMode, InferenceSource };
