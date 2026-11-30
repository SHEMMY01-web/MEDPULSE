# 🩺 MedPulse: Offline-First Hybrid Clinical AI Study Engine
> **Built for the [#BuildHybridAI 2026 Hackathon](https://devpost.com/submit-to/31808-buildhybridai-2026)**  
> *Leveraging Google Firebase AI Logic Hybrid Inference (`InferenceMode.ONLY_IN_CLOUD` & `InferenceMode.PREFER_ON_DEVICE`) with Chrome Built-in AI (Gemini Nano).*

[![Firebase AI Logic](https://img.shields.io/badge/Firebase-AI%20Logic%20v13+-FFA611?style=flat&logo=firebase&logoColor=white)](https://firebase.google.com/docs/ai-logic)
[![Chrome Built-in AI](https://img.shields.io/badge/Chrome-Built--in%20AI%20(Gemini%20Nano)-4285F4?style=flat&logo=googlechrome&logoColor=white)](https://developer.chrome.com/docs/ai/built-in)
[![Cloud AI](https://img.shields.io/badge/Cloud%20AI-Gemini%203.5%20Flash--Lite-34A853?style=flat&logo=google&logoColor=white)](https://deepmind.google/technologies/gemini/)
[![Storage](https://img.shields.io/badge/Local%20Storage-IndexedDB%20(idb--keyval)-0357ee?style=flat)](https://github.com/jakearchibald/idb-keyval)
[![PWA](https://img.shields.io/badge/PWA-100%25%20Offline%20Ready-0f172a?style=flat)](https://web.dev/progressive-web-apps/)
[![License](https://img.shields.io/badge/License-Apache%202.0-blue.svg)](LICENSE)

---

## 🌐 Live Production Application
🔗 **Live Web App:** [https://medical-hybrid-study.web.app](https://medical-hybrid-study.web.app)  
🎥 **Submission Video:** [YouTube Demo Walkthrough](https://youtu.be/your-demo-link) *(replace with your submission link)*  
🏆 **Devpost Submission:** [#BuildHybridAI 2026 on Devpost](https://devpost.com/submit-to/31808-buildhybridai-2026)

---

## 💡 The Clinical Problem
Medical students (MBBS/MD) face an intense study workload while training in environments with **severely degraded or non-existent connectivity**:
- Sub-level hospital basements & surgical ward corridors.
- Anatomy dissection suites & emergency call rooms.
- Rural community health postings and daily public transit commutes.

Existing cloud-only AI study assistants (ChatGPT, Claude, NotebookLM) fail completely when connectivity drops. Medical students are left stranded with dense, 50+ slide PDF lectures containing critical drug dosages, blood pressure treatment thresholds, and clinical guidelines that must be recalled under pressure.

---

## 🚀 The Solution: MedPulse Hybrid Engine
**MedPulse** bridges the divide between heavy cloud processing and zero-latency offline recall using **Firebase AI Logic Hybrid Inference**:

1. **In-Cloud Heavy Synthesis (`InferenceMode.ONLY_IN_CLOUD`)**:
   - Parses large 50+ slide medical PDFs in 12-page batches using `gemini-3.5-flash-lite`.
   - Enforces strict JSON schemas to extract verbatim clinical cutoffs (e.g. `BP < 140/90`, `eGFR < 30 mL/min`, `500 mg PO TID`) and clinical pearls.
2. **Local Persistence (Zero-Server Architecture)**:
   - Saves compiled study packs and full PDF binary canvases directly in browser **IndexedDB** (`idb-keyval`). No external database or account creation required.
3. **On-Device Grounded Q&A & Viva Practice (`InferenceMode.PREFER_ON_DEVICE`)**:
   - When studying, MedPulse queries the local **MiniSearch** lexical/semantic index and generates grounded answers and clinical viva quiz questions using Chrome's built-in **Gemini Nano** (`LanguageModel` Prompt API).
   - Once compiled, students can turn off Wi-Fi, enter airplane mode, and study with **zero data consumption, 100% data privacy, and instant sub-second response times**.
4. **Seamless Cloud Fallback**:
   - If a student accesses MedPulse on a mobile device or a browser without Gemini Nano, the hybrid router gracefully routes Q&A and Quiz generation through Cloud AI while displaying transparent engine badges.

---

## 🏗️ Architecture & Data Flow

```mermaid
flowchart TD
    subgraph Client["Student Browser (PWA)"]
        PDF["📄 Medical Lecture PDF (40–100+ slides)"] --> PDFJS["pdfjs-dist in-browser extractor"]
        PDFJS --> BATCH["12-Slide Batching Engine"]
        
        subgraph CloudPhase["Phase 1: Cloud Compilation (Online)"]
            BATCH -->|"InferenceMode.ONLY_IN_CLOUD\n(Strict JSON Schema)"| CLOUD_AI["☁️ Gemini 3.5 Flash-Lite\n(via Firebase AI Logic)"]
            CLOUD_AI -->|"Structured JSON Chunks"| IDB[("💾 IndexedDB (idb-keyval)\n• Slide chunks\n• PDF canvas blobs")]
        end
        
        subgraph LocalPhase["Phase 2: Offline Study & Grounding (100% Offline)"]
            IDB --> MS["🔍 MiniSearch Local Index"]
            Q["Student Query / Viva Practice"] --> MS
            MS -->|"Top 2 Grounded Slides\n(Numeric Precision Retained)"| ROUTER{"Firebase AI Logic\nInference Router\n(PREFER_ON_DEVICE)"}
            
            ROUTER -->|"Gemini Nano Available\n(Chrome Prompt API)"| NANO["⚡ On-Device Gemini Nano\n• 0 ms latency\n• 0 KB cellular data\n• 100% private"]
            ROUTER -->|"Nano Unavailable / Incompatible"| CLOUD_FALLBACK["☁️ Cloud Fallback\n(Gemini 3.5 Flash-Lite)"]
            
            NANO --> UI["📱 MedPulse Clinical Workspace\n• Grounded Q&A with [Slide X] chips\n• Active Recall Viva Quiz with streaming grading\n• 1:1 Synchronized PDF Canvas Inspector"]
            CLOUD_FALLBACK --> UI
        end
    end
```

---

## 🔬 Key Architectural Highlights for Hackathon Judges

### 1. Proper Firebase AI Logic Dual-Model Configuration (`src/firebase.ts`)
```typescript
import { getAI, getGenerativeModel, GoogleAIBackend, InferenceMode } from "firebase/ai";

export const ai = getAI(app, { backend: new GoogleAIBackend() });

// 1. Cloud Compiler: Strict in-cloud batching with guaranteed JSON output
export const cloudCompilerModel = getGenerativeModel(ai, {
  mode: InferenceMode.ONLY_IN_CLOUD,
  inCloudParams: {
    model: "gemini-3.5-flash-lite",
    generationConfig: { responseMimeType: "application/json" },
  },
});

// 2. Hybrid Study Engine: Prefers Gemini Nano on-device, falls back to Cloud AI
export const hybridStudyModel = getGenerativeModel(ai, {
  mode: InferenceMode.PREFER_ON_DEVICE,
  inCloudParams: { model: "gemini-3.5-flash-lite" },
});
```

### 2. Live Dynamic Engine Telemetry
Every single streamed chunk and final answer inspects `result.response.inferenceSource` to inform the user whether inference occurred locally or in the cloud:
- **`⚡ On-Device · Gemini Nano`**: Inference executed entirely inside the browser's local sandbox via Chrome Prompt API.
- **`☁️ Cloud AI · Gemini 3.5 Flash-Lite`**: Seamless serverless fallback executed via Firebase AI Logic.

### 3. Anti-Hallucination & Cross-Deck Isolation
- **Stop-word filtering & lexical tokenization**: Common conversational words are stripped to prevent generic false-positive matches across slide sets.
- **Anti-Hallucination Guardrails**: Queries on topics not found in the active deck are rejected fast-path with clear clinical boundaries, preventing models from hallucinating out-of-syllabus answers.
- **Deterministic Offline Compilation Fallback**: If a student is completely offline during upload, MedPulse falls back to a deterministic text/heading parser that extracts pages and builds the MiniSearch index locally.

### 4. 1:1 PDF Canvas Page Alignment
Many clinical presentations contain diagram-only slides, title slides, or complex charts. MedPulse extracts every single page number consecutively so that tapping citation `[Slide 14]` in a grounded answer opens the exact corresponding page in the high-resolution PDF canvas viewer.

### 5. Medical-Grade Clean Mobile UI
- Implements strict **4 Golden Rules of Clean Mobile UI Design**:
  - 8pt spatial grid & concentric corner radius math.
  - Dedicated **docked mobile composer** with zero screen-void bugs.
  - Native **bottom sheet modal drawers** on mobile viewports.
  - Strict 3-color clinical palette (Medical Blue `#0357ee`, Pure White `#ffffff`, Deep Navy `#0f172a`), strictly avoiding visual clutter or box-in-a-box fatigue.

---

## 📂 Codebase Directory Tour

| File Path | Description & Architectural Significance |
| :--- | :--- |
| **[`src/firebase.ts`](src/firebase.ts)** | Firebase App Check + Firebase AI Logic setup configuring `ONLY_IN_CLOUD` and `PREFER_ON_DEVICE` models. |
| **[`src/services/hybridStudy.ts`](src/services/hybridStudy.ts)** | MiniSearch local indexing, grounded Q&A streaming, fast-path refusal heuristics, and Viva quiz grading. |
| **[`src/services/slideCompiler.ts`](src/services/slideCompiler.ts)** | 12-page batched PDF compiler, structured JSON parsing, and 1:1 page-to-canvas alignment. |
| **[`src/services/storage.ts`](src/services/storage.ts)** | IndexedDB client-side database management (`idb-keyval`) for local offline study packs and PDF blobs. |
| **[`src/components/NanoModelButton.tsx`](src/components/NanoModelButton.tsx)** | Real-time Chrome Prompt API lifecycle detector (`checking`, `available`, `downloadable`, `downloading`, `unavailable`). |
| **[`src/components/SetupWizardModal.tsx`](src/components/SetupWizardModal.tsx)** | Interactive setup guide explaining Chrome Desktop 139+ Gemini Nano flags and on-device benefits. |
| **[`src/components/QAPanel.tsx`](src/components/QAPanel.tsx)** | Grounded Q&A interface with tactile `[Slide X]` interactive chips and docked AI composer. |
| **[`src/components/QuizPanel.tsx`](src/components/QuizPanel.tsx)** | Viva clinical exam simulator with active recall questions, answer composer, and streaming grading. |
| **[`src/components/PackViewer.tsx`](src/components/PackViewer.tsx)** | Instant-searchable slide catalog with keyword filters and 1-tap PDF slide inspector. |
| **[`src/components/SlideViewerModal.tsx`](src/components/SlideViewerModal.tsx)** | Split-view offline slide modal rendering vector PDF canvas alongside compiled notes. |

---

## 🧪 Automated Test Suite
MedPulse includes a comprehensive Vitest test suite (`src/__tests__/hybridStudy.test.ts`) covering core business logic and edge cases:
- ✅ Quiz verdict parsing (`CORRECT`, `PARTIALLY_CORRECT`, `INCORRECT`).
- ✅ Fast-path grading for blank, "pass", or "I don't know" answers.
- ✅ MiniSearch lexical indexing and exact clinical threshold retrieval.
- ✅ Boilerplate slide exclusion (filtering out disclosures, copyright, and faculty contacts).
- ✅ Multi-page raw text splitting.

Run the test suite locally:
```bash
npm test
```

---

## 🛠️ How to Run Locally

### Prerequisites
- Node.js 20+ or 22+
- npm or pnpm
- Google Chrome Desktop v139+ *(for on-device Gemini Nano testing)*

### 1. Clone & Install Dependencies
```bash
git clone https://github.com/SHEMMY01-web/MEDPULSE.git
cd MEDPULSE
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```
Fill in your Firebase project credentials in `.env.local`:
```ini
VITE_FIREBASE_API_KEY=your_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
VITE_FIREBASE_APP_ID=your_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id
VITE_RECAPTCHA_SITE_KEY=your_recaptcha_key
```

### 3. Start Development Server
```bash
npm run dev
```

---

## 🖥️ Enabling Gemini Nano in Chrome Desktop (Testing On-Device AI)

To test MedPulse using genuine on-device Gemini Nano:
1. Launch **Google Chrome Desktop (v139+)**.
2. Navigate to:
   ```text
   chrome://flags/#prompt-api-for-gemini-nano-multimodal-input
   ```
3. Set the flag to **Enabled** and click **Relaunch**.
4. Open [https://medical-hybrid-study.web.app](https://medical-hybrid-study.web.app) (or `http://localhost:5173`).
5. Click **Download Gemini Nano** in the header. Chrome will download the on-device model components in the background.
6. Once the status shows **`⚡ Nano`**, toggle **DevTools → Network → Offline** (or turn off Wi-Fi).
7. Ask questions or run Viva quizzes — notice the instant streaming responses tagged with **`⚡ On-Device · Gemini Nano`** with zero internet connection!

---

## 📜 License
This project is open-source under the [Apache License 2.0](LICENSE).
Built with passion for the **#BuildHybridAI 2026 Hackathon**.
