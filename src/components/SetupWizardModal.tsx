import { useCallback, useEffect, useState } from "react";
import type { NanoAvailability } from "./NanoModelButton";
import {
  IconCpu,
  IconCheck,
  IconCopy,
  IconX,
  IconAlertCircle,
  IconCheckCircle,
  IconSparkles,
} from "./Icons";

interface SetupWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onStatusChange?: (status: NanoAvailability, detail: string) => void;
}

interface LanguageModelMonitor {
  addEventListener(
    type: "downloadprogress",
    listener: (event: { loaded: number; total?: number }) => void
  ): void;
}

interface LanguageModelAPI {
  availability(): Promise<"available" | "downloadable" | "downloading" | "unavailable">;
  create(options?: { monitor?: (monitor: LanguageModelMonitor) => void }): Promise<{
    destroy?: () => void;
  }>;
}

function getLanguageModel(): LanguageModelAPI | undefined {
  return (globalThis as unknown as { LanguageModel?: LanguageModelAPI }).LanguageModel;
}

export function SetupWizardModal({
  isOpen,
  onClose,
  onStatusChange,
}: SetupWizardModalProps) {
  const [status, setStatus] = useState<NanoAvailability>("checking");
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [copiedFlag, setCopiedFlag] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const checkStatus = useCallback(async () => {
    setErrorMsg(null);
    setStatus("checking");
    const lm = getLanguageModel();
    if (!lm) {
      setStatus("unsupported");
      onStatusChange?.(
        "unsupported",
        "Chrome Prompt API missing. Chrome Desktop v139+ with flags required."
      );
      return;
    }

    try {
      const avail = await lm.availability();
      if (avail === "available") {
        setStatus("available");
        onStatusChange?.("available", "Gemini Nano Ready");
      } else if (avail === "downloadable") {
        setStatus("downloadable");
        onStatusChange?.("downloadable", "Download available");
      } else if (avail === "downloading") {
        setStatus("downloading");
        onStatusChange?.("downloading", "Download in progress");
      } else {
        setStatus("unavailable");
        onStatusChange?.("unavailable", "Gemini Nano not enabled or insufficient disk space");
      }
    } catch (err) {
      setStatus("unavailable");
      setErrorMsg(err instanceof Error ? err.message : "Failed to query LanguageModel API");
    }
  }, [onStatusChange]);

  useEffect(() => {
    if (isOpen) {
      void checkStatus();
    }
  }, [isOpen, checkStatus]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  const handleStartDownload = async () => {
    const lm = getLanguageModel();
    if (!lm) return;
    setErrorMsg(null);
    setStatus("downloading");
    setDownloadProgress(0);

    try {
      const session = await lm.create({
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => {
            const pct = Math.min(100, Math.round((e.loaded ?? 0) * 100));
            setDownloadProgress(pct);
            onStatusChange?.("downloading", `Downloading Gemini Nano (${pct}%)...`);
          });
        },
      });
      session.destroy?.();
      setDownloadProgress(100);
      await checkStatus();
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Download interrupted. Please check your internet and disk space (approx. 1.5 GB required)."
      );
      setStatus("downloadable");
      setDownloadProgress(null);
    }
  };

  const handleCopyFlag = async () => {
    const flag = "chrome://flags/#prompt-api-for-gemini-nano-multimodal-input";
    try {
      await navigator.clipboard.writeText(flag);
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 2500);
    } catch {
      // fallback
      setCopiedFlag(true);
      setTimeout(() => setCopiedFlag(false), 2500);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-wizard-title"
    >
      <div
        className="modal-container setup-modal-container"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="modal-header">
          <div className="modal-title-group">
            <span className="modal-badge">
              <IconCpu size={12} /> On-Device AI
            </span>
            <h3 id="setup-wizard-title" className="modal-slide-topic setup-modal-heading">
              Gemini Nano Offline Setup
            </h3>
          </div>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close setup modal"
            title="Close (Esc)"
          >
            <IconX size={16} />
          </button>
        </header>

        <div className="modal-body setup-modal-body">
          {/* Status summary banner */}
          <div className={`setup-status-card status-card-${status}`}>
            <div className="setup-status-icon">
              {status === "available" && <IconCheckCircle size={22} />}
              {status === "downloadable" && <IconSparkles size={22} />}
              {status === "downloading" && <IconCpu size={22} className="spin-pulse" />}
              {(status === "unsupported" || status === "unavailable") && <IconAlertCircle size={22} />}
              {status === "checking" && <IconCpu size={22} className="spin-pulse" />}
            </div>
            <div className="setup-status-content">
              <h4>
                {status === "available" && "Gemini Nano Ready & Active"}
                {status === "downloadable" && "Ready to Download Gemini Nano"}
                {status === "downloading" && `Downloading Model (${downloadProgress ?? 0}%)`}
                {status === "unsupported" && "Chrome Desktop 139+ Required"}
                {status === "unavailable" && "Feature Flag or Disk Space Needed"}
                {status === "checking" && "Checking Device AI Capabilities..."}
              </h4>
              <p>
                {status === "available" &&
                  "Your browser has Gemini Nano installed. You can study lecture slides, run grounded Q&A, and practice clinical vignettes completely offline with zero data consumption."}
                {status === "downloadable" &&
                  "Your device supports Chrome's built-in AI. Download the ~1.5 GB on-device model once to study everywhere without internet."}
                {status === "downloading" &&
                  "Downloading Gemini Nano to your browser cache. This runs in the background. Please keep this tab open."}
                {(status === "unsupported" || status === "unavailable") &&
                  "On-device AI requires Chrome Desktop with the Prompt API enabled. While online, your study sessions automatically use Cloud AI seamlessly."}
                {status === "checking" &&
                  "Verifying on-device model availability..."}
              </p>
            </div>
          </div>

          {errorMsg && (
            <div className="alert alert-error" role="alert">
              <IconAlertCircle size={16} />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Download Progress Bar */}
          {status === "downloading" && (
            <div className="setup-download-box">
              <div className="setup-progress-bar-track">
                <div
                  className="setup-progress-bar-fill"
                  style={{ width: `${downloadProgress ?? 0}%` }}
                />
              </div>
              <div className="setup-progress-label">
                <span>Downloading weights...</span>
                <span>{downloadProgress ?? 0}%</span>
              </div>
            </div>
          )}

          {/* Action for Downloadable state */}
          {status === "downloadable" && (
            <div className="setup-action-card">
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={() => void handleStartDownload()}
              >
                <IconCpu size={16} /> Download Gemini Nano (~1.5 GB)
              </button>
              <span className="setup-note">
                Stored securely in your local browser sandbox. No ongoing mobile data usage.
              </span>
            </div>
          )}

          {/* Step-by-Step Instructions if unsupported/unavailable */}
          {(status === "unsupported" || status === "unavailable") && (
            <div className="setup-steps-list">
              <h5 className="setup-steps-title">How to enable Offline On-Device AI in Chrome:</h5>
              <ol className="setup-ordered-list">
                <li>
                  <span className="step-num">1</span>
                  <div className="step-content">
                    <strong>Use Chrome Desktop 139+</strong>
                    <p>On-device Gemini Nano is available in modern desktop Chrome builds.</p>
                  </div>
                </li>
                <li>
                  <span className="step-num">2</span>
                  <div className="step-content">
                    <strong>Enable the Chrome Flag</strong>
                    <p>Paste the following flag URL into your Chrome address bar and set it to <em>Enabled</em>:</p>
                    <div className="flag-copy-box">
                      <code>chrome://flags/#prompt-api-for-gemini-nano-multimodal-input</code>
                      <button
                        type="button"
                        className="btn-copy-flag"
                        onClick={() => void handleCopyFlag()}
                        title="Copy flag link"
                      >
                        {copiedFlag ? (
                          <>
                            <IconCheck size={13} /> Copied!
                          </>
                        ) : (
                          <>
                            <IconCopy size={13} /> Copy Flag
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </li>
                <li>
                  <span className="step-num">3</span>
                  <div className="step-content">
                    <strong>Ensure Disk Space &amp; Relaunch</strong>
                    <p>Ensure at least 2 GB of free disk space, then click <em>Relaunch</em> in Chrome.</p>
                  </div>
                </li>
              </ol>
            </div>
          )}

          {/* Value props summary */}
          <div className="setup-benefits-grid">
            <div className="benefit-item">
              <div className="benefit-title">Zero Internet Needed</div>
              <div className="benefit-desc">Study in hospital basements, clinics, or during travel.</div>
            </div>
            <div className="benefit-item">
              <div className="benefit-title">Instant Recall</div>
              <div className="benefit-desc">Low-latency streaming responses without network roundtrips.</div>
            </div>
            <div className="benefit-item">
              <div className="benefit-title">100% Private</div>
              <div className="benefit-desc">All slide processing and queries remain entirely on your device.</div>
            </div>
          </div>
        </div>

        <footer className="modal-footer setup-modal-footer">
          {(status === "unsupported" || status === "unavailable") && (
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void checkStatus()}
            >
              Check Again
            </button>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={onClose}
          >
            {status === "available" ? "Start Studying" : "Continue with Cloud AI"}
          </button>
        </footer>
      </div>
    </div>
  );
}
