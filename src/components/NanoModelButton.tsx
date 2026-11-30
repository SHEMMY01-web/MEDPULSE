/**
 * ============================================================================
 * #BuildHybridAI 2026 — Chrome Prompt API (Gemini Nano) Lifecycle Manager
 * ============================================================================
 * Architecture Overview for Judges:
 * Inspects `window.LanguageModel` (Chrome Built-in AI) availability states:
 * - "available": Gemini Nano binary is cached and ready for local inference.
 * - "downloadable": Chrome flags are active; triggers one-time model download (~1.5GB).
 * - "downloading": Monitors real-time downloadprogress events via `LanguageModelMonitor`.
 * - "unavailable" / "unsupported": Device lacks Prompt API; seamlessly routes to Cloud AI.
 * ============================================================================
 */
import { useCallback, useEffect, useState } from "react";
import { IconCpu } from "./Icons";

export type NanoAvailability =
  | "available"
  | "downloadable"
  | "downloading"
  | "unavailable"
  | "unsupported"
  | "checking";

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

interface NanoModelButtonProps {
  onStatusChange?: (status: NanoAvailability, detail: string) => void;
  onOpenSetup?: () => void;
}

export function NanoModelButton({ onStatusChange, onOpenSetup }: NanoModelButtonProps) {
  const [status, setStatus] = useState<NanoAvailability>("checking");
  const [progress, setProgress] = useState<number | null>(null);

  const updateState = useCallback(
    (nextStatus: NanoAvailability, nextDetail: string) => {
      setStatus(nextStatus);
      onStatusChange?.(nextStatus, nextDetail);
    },
    [onStatusChange]
  );

  const checkAvailability = useCallback(async () => {
    const lm = getLanguageModel();
    if (!lm) {
      updateState(
        "unsupported",
        "Prompt API missing. Use Google Chrome Desktop v139+ with #prompt-api-for-gemini-nano-multimodal-input enabled."
      );
      return;
    }

    try {
      updateState("checking", "Checking on-device Gemini Nano availability...");
      const availability = await lm.availability();
      if (availability === "available") {
        updateState("available", "Gemini Nano Ready");
      } else if (availability === "downloadable") {
        updateState("downloadable", "Click to download Gemini Nano for offline use");
      } else if (availability === "downloading") {
        updateState("downloading", "Gemini Nano download in progress...");
      } else {
        updateState(
          "unavailable",
          "On-device Gemini Nano is unavailable on this browser/device. Answers will use Cloud fallback while online."
        );
      }
    } catch (err) {
      updateState(
        "unavailable",
        err instanceof Error ? err.message : "Failed to check LanguageModel availability"
      );
    }
  }, [updateState]);

  useEffect(() => {
    void checkAvailability();
  }, [checkAvailability]);

  const handleClick = async () => {
    if (status === "unsupported" || status === "unavailable") {
      onOpenSetup?.();
      return;
    }
    const lm = getLanguageModel();
    if (!lm) {
      onOpenSetup?.();
      return;
    }

    try {
      const current = await lm.availability();
      if (current === "available") {
        updateState("available", "Gemini Nano Ready");
        return;
      }
      if (current === "unavailable") {
        onOpenSetup?.();
        return;
      }

      setProgress(0);
      updateState("downloading", "Downloading Gemini Nano...");

      const session = await lm.create({
        monitor(m) {
          m.addEventListener("downloadprogress", (e) => {
            const pct = Math.round((e.loaded ?? 0) * 100);
            setProgress(pct);
            updateState("downloading", `Downloading Gemini Nano (${pct}%)...`);
          });
        },
      });
      session.destroy?.();
      await checkAvailability();
      setProgress(null);
    } catch (err) {
      setProgress(null);
      updateState(
        "unavailable",
        err instanceof Error ? err.message : "Failed to download Gemini Nano"
      );
    }
  };

  const labelMap: Record<NanoAvailability, string> = {
    checking: "Checking Engine...",
    available: "⚡ On-Device Ready",
    downloadable: "⚡ Download Nano",
    downloading: progress !== null ? `⚡ Downloading (${progress}%)` : "⚡ Downloading...",
    unavailable: "☁ Cloud AI Active",
    unsupported: "☁ Cloud AI Active",
  };

  const shortLabelMap: Record<NanoAvailability, string> = {
    checking: "Checking...",
    available: "⚡ Nano",
    downloadable: "⚡ Get",
    downloading: progress !== null ? `⚡ ${progress}%` : "⚡ DL...",
    unavailable: "☁ Cloud",
    unsupported: "☁ Cloud",
  };

  return (
    <button
      type="button"
      className={`nano-status-btn status-${status}`}
      onClick={handleClick}
      title={
        status === "available"
          ? "Gemini Nano is active and ready for offline inference"
          : status === "downloadable"
            ? "Click to download Gemini Nano for offline study"
            : "Click to open Setup Guide for Offline AI"
      }
      disabled={status === "downloading" || status === "checking"}
    >
      <IconCpu size={14} className="nano-icon" />
      <span className="status-dot" aria-hidden="true" />
      <span className="nano-label-desktop">{labelMap[status]}</span>
      <span className="nano-label-mobile">{shortLabelMap[status]}</span>
    </button>
  );
}
