import React, { useCallback, useRef, useState } from "react";
import { extractPdfPages, compileStudyPackFromPages, splitRawTextToPages } from "../services/slideCompiler";
import { savePdfBlob } from "../services/storage";
import type { CompileProgress, StudyPack } from "../types/study";
import {
  IconUpload,
  IconFileText,
  IconCloud,
  IconCheckCircle,
  IconAlertCircle,
  IconDatabase,
} from "./Icons";

interface UploadPanelProps {
  onCompiled: (pack: StudyPack) => void;
  disabled?: boolean;
}

export function UploadPanel({ onCompiled, disabled }: UploadPanelProps) {
  const [mode, setMode] = useState<"pdf" | "text">("pdf");
  const [rawText, setRawText] = useState("");
  const [fileName, setFileName] = useState("");
  const [compiling, setCompiling] = useState(false);
  const [progress, setProgress] = useState<CompileProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const startPdfCompile = useCallback(
    async (file: File) => {
      setCompiling(true);
      setError(null);
      setProgress(null);
      setFileName(file.name);

      try {
        const pages = await extractPdfPages(file, (p) => setProgress(p));
        if (pages.length === 0) {
          setError("No readable text found in this PDF. Please upload a standard lecture slide deck.");
          setCompiling(false);
          return;
        }

        const { pack } = await compileStudyPackFromPages(
          file.name.replace(/\.pdf$/i, ""),
          pages,
          "pdf",
          (p) => setProgress(p)
        );

        setProgress({
          stage: "saving",
          totalSlides: pages.length,
          completedSlides: pages.length,
          percent: 95,
          label: "Saving offline canvas and search index...",
        });

        await savePdfBlob(pack.id, file);
        pack.hasPdf = true;

        setProgress({
          stage: "done",
          totalSlides: pages.length,
          completedSlides: pages.length,
          percent: 100,
          label: `${pages.length} slides ready for offline study!`,
        });

        // Brief delay for student to see 100% completion before transition
        setTimeout(() => {
          onCompiled(pack);
        }, 600);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to compile lecture PDF.");
        setCompiling(false);
      }
    },
    [onCompiled]
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      void startPdfCompile(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled && !compiling) {
      setIsDragging(true);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (disabled || compiling) return;
    const file = e.dataTransfer.files?.[0];
    if (file && file.type === "application/pdf") {
      void startPdfCompile(file);
    } else if (file) {
      setError("Please drop a valid .pdf lecture document.");
    }
  };

  const handleTextCompile = useCallback(async () => {
    if (rawText.trim().length < 50) {
      setError("Paste at least 50 characters of lecture content.");
      return;
    }
    setCompiling(true);
    setError(null);
    setProgress(null);

    try {
      const pages = splitRawTextToPages(rawText);

      setProgress({
        stage: "extracting",
        totalSlides: pages.length,
        completedSlides: pages.length,
        percent: 15,
        label: `Parsed ${pages.length} slides. Indexing content...`,
      });

      const { pack } = await compileStudyPackFromPages(
        "Lecture Notes",
        pages,
        "text",
        (p) => setProgress(p)
      );

      setProgress({
        stage: "saving",
        totalSlides: pages.length,
        completedSlides: pages.length,
        percent: 95,
        label: "Saving offline search index...",
      });

      setProgress({
        stage: "done",
        totalSlides: pages.length,
        completedSlides: pages.length,
        percent: 100,
        label: "Lecture ready for study!",
      });

      setTimeout(() => {
        onCompiled(pack);
      }, 500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Compilation failed.");
      setCompiling(false);
    }
  }, [rawText, onCompiled]);

  return (
    <div className="upload-panel">
      <div className="tab-pill-group upload-mode-tabs">
        <button
          type="button"
          className={`tab-pill ${mode === "pdf" ? "tab-pill-active" : ""}`}
          onClick={() => setMode("pdf")}
          disabled={compiling}
        >
          <IconFileText size={14} />
          <span>Lecture PDF</span>
        </button>
        <button
          type="button"
          className={`tab-pill ${mode === "text" ? "tab-pill-active" : ""}`}
          onClick={() => setMode("text")}
          disabled={compiling}
        >
          <IconUpload size={14} />
          <span>Paste Notes</span>
        </button>
      </div>

      {mode === "pdf" ? (
        <div
          className={`file-dropzone ${isDragging ? "dropzone-dragging" : ""} ${compiling ? "dropzone-compiling" : ""}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <input
            type="file"
            id="pdf-upload-input"
            accept=".pdf"
            ref={fileRef}
            onChange={handleFileChange}
            disabled={disabled || compiling}
            className="file-input-hidden"
          />
          <label htmlFor="pdf-upload-input" className="file-dropzone-label">
            <IconFileText size={32} className="dropzone-icon" />
            <div className="dropzone-text">
              <strong>{compiling ? (fileName || "Processing PDF...") : "Drop Lecture PDF here or browse"}</strong>
              <span className="dropzone-hint">
                {compiling
                  ? "Auto-compiling slides for offline study..."
                  : "Upload any MBBS slide deck — automatically compiles into an offline study pack"}
              </span>
            </div>
          </label>
        </div>
      ) : (
        <div className="text-mode-container">
          <textarea
            className="text-input"
            placeholder="Paste lecture notes, slide transcripts, or clinical syllabus text here..."
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            rows={6}
            disabled={disabled || compiling}
          />
          <button
            type="button"
            className="btn btn-primary btn-block"
            onClick={() => void handleTextCompile()}
            disabled={disabled || compiling || rawText.trim().length < 50}
          >
            <IconCloud size={16} />
            <span>{compiling ? "Compiling..." : "Compile Notes"}</span>
          </button>
        </div>
      )}

      {/* Real-Time Compilation Progress & Slide Tiles */}
      {progress && (
        <div className="compilation-progress-card">
          <div className="progress-header">
            <div className="progress-title-row">
              <span className="progress-stage-title">
                {progress.stage === "extracting" && (
                  <>
                    <IconFileText size={15} /> 1. Reading PDF Pages...
                  </>
                )}
                {progress.stage === "compiling" && (
                  <>
                    <IconCloud size={15} /> 2. Indexing Slides ({progress.completedSlides}/{progress.totalSlides})...
                  </>
                )}
                {progress.stage === "saving" && (
                  <>
                    <IconDatabase size={15} /> 3. Saving Offline...
                  </>
                )}
                {progress.stage === "done" && (
                  <>
                    <IconCheckCircle size={15} /> Ready for Offline Study!
                  </>
                )}
              </span>
              <span className="progress-percent">{progress.percent}%</span>
            </div>
            <div className="progress-bar-track">
              <div
                className="progress-bar-fill"
                style={{ width: `${Math.min(100, Math.max(0, progress.percent))}%` }}
              />
            </div>
            <p className="progress-status-label">{progress.label}</p>
          </div>

          {progress.totalSlides > 0 && (
            <div className="slide-tiles-container">
              <div className="slide-tiles-header">
                <span className="tiles-heading">
                  Slides Compiled: {progress.completedSlides} of {progress.totalSlides}
                </span>
              </div>
              <div className="slide-tiles-grid">
                {Array.from({ length: progress.totalSlides }, (_, i) => {
                  const slideNum = i + 1;
                  let status: "completed" | "active" | "queued" = "queued";
                  if (slideNum <= progress.completedSlides) {
                    status = "completed";
                  } else if (
                    progress.activeStart !== undefined &&
                    progress.activeEnd !== undefined &&
                    slideNum >= progress.activeStart &&
                    slideNum <= progress.activeEnd
                  ) {
                    status = "active";
                  }

                  return (
                    <div
                      key={`slide-tile-${slideNum}`}
                      className={`slide-tile slide-tile-${status}`}
                      title={`Slide ${slideNum}: ${status === "completed"
                        ? "Compiled"
                        : status === "active"
                          ? "Currently Compiling"
                          : "Queued"
                        }`}
                    >
                      {slideNum}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="alert alert-error" role="alert">
          <IconAlertCircle size={16} />
          <span>
            <strong>Error:</strong> {error}
          </span>
        </div>
      )}
    </div>
  );
}
