import { useCallback, useEffect, useRef, useState } from "react";
import * as pdfjsLib from "pdfjs-dist";
import { loadPdfBlob } from "../services/storage";
import type { StudyPack } from "../types/study";
import {
  IconBookOpen,
  IconX,
  IconChevronLeft,
  IconChevronRight,
  IconSparkles,
  IconSearch,
} from "./Icons";

interface SlideViewerModalProps {
  pack: StudyPack;
  currentSlideNumber: number;
  onClose: () => void;
  onNavigate: (slideNumber: number) => void;
  onAskAboutSlide?: (prompt: string) => void;
}

export function SlideViewerModal({
  pack,
  currentSlideNumber,
  onClose,
  onNavigate,
  onAskAboutSlide,
}: SlideViewerModalProps) {
  const [loadingPdf, setLoadingPdf] = useState(false);
  const [renderingPage, setRenderingPage] = useState(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [zoomScale, setZoomScale] = useState<number>(1);
  const [showVerbatim, setShowVerbatim] = useState(false);
  const [mobileTab, setMobileTab] = useState<"visual" | "details">("visual");

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const renderTaskRef = useRef<pdfjsLib.RenderTask | null>(null);

  const totalSlides = pack.slides.length;
  const currentChunk =
    pack.slides.find((s) => s.slide_number === currentSlideNumber) ||
    pack.slides[currentSlideNumber - 1] ||
    pack.slides[0];

  // Load PDF Document Once
  useEffect(() => {
    let cancelled = false;
    if (!pack.hasPdf) {
      setMobileTab("details");
      return;
    }

    async function fetchPdf() {
      setLoadingPdf(true);
      setPdfError(null);
      try {
        const stored = await loadPdfBlob(pack.id);
        if (!stored) {
          throw new Error("No PDF file cached for this lecture.");
        }
        const buffer =
          stored instanceof Blob
            ? await stored.arrayBuffer()
            : stored instanceof ArrayBuffer
              ? stored
              : (stored as Uint8Array).buffer;

        const doc = await pdfjsLib.getDocument({
          data: new Uint8Array(buffer as ArrayBuffer),
        }).promise;
        if (!cancelled) {
          pdfDocRef.current = doc;
          setLoadingPdf(false);
        }
      } catch (err) {
        if (!cancelled) {
          console.warn("Could not load PDF document:", err);
          setPdfError(err instanceof Error ? err.message : "Failed to load offline PDF");
          setLoadingPdf(false);
          setMobileTab("details");
        }
      }
    }

    void fetchPdf();
    return () => {
      cancelled = true;
    };
  }, [pack.id, pack.hasPdf]);

  // Render Canvas Page whenever currentSlideNumber or zoom changes
  const renderSlide = useCallback(async () => {
    if (!pdfDocRef.current || !canvasRef.current) return;

    try {
      if (renderTaskRef.current) {
        renderTaskRef.current.cancel();
      }

      setRenderingPage(true);
      const safePageNum = Math.min(
        Math.max(1, currentSlideNumber),
        pdfDocRef.current.numPages
      );
      const page = await pdfDocRef.current.getPage(safePageNum);

      const canvas = canvasRef.current;
      if (!canvas) return;

      const container = containerRef.current;
      const targetWidth = container
        ? Math.max(280, container.clientWidth - 32)
        : 640;
      const unscaledViewport = page.getViewport({ scale: 1 });
      const baseScale = targetWidth / unscaledViewport.width;
      const effectiveScale = baseScale * zoomScale;
      const dpr = window.devicePixelRatio || 1;
      const viewport = page.getViewport({ scale: effectiveScale * dpr });

      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      canvas.style.width = `${Math.floor(viewport.width / dpr)}px`;
      canvas.style.height = `${Math.floor(viewport.height / dpr)}px`;

      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const renderTask = page.render({ canvasContext: ctx, viewport, canvas });
      renderTaskRef.current = renderTask;
      await renderTask.promise;
      setRenderingPage(false);
    } catch (err: unknown) {
      if (
        err &&
        typeof err === "object" &&
        "name" in err &&
        err.name === "RenderingCancelledException"
      ) {
        return;
      }
      console.warn("PDF Page render error:", err);
      setRenderingPage(false);
    }
  }, [currentSlideNumber, zoomScale]);

  useEffect(() => {
    void renderSlide();
  }, [renderSlide, loadingPdf]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && currentSlideNumber > 1) {
        onNavigate(currentSlideNumber - 1);
      } else if (e.key === "ArrowRight" && currentSlideNumber < totalSlides) {
        onNavigate(currentSlideNumber + 1);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentSlideNumber, totalSlides, onClose, onNavigate]);

  const handlePrev = () => {
    if (currentSlideNumber > 1) onNavigate(currentSlideNumber - 1);
  };

  const handleNext = () => {
    if (currentSlideNumber < totalSlides) onNavigate(currentSlideNumber + 1);
  };

  const handleAsk = () => {
    if (!currentChunk) return;
    const prompt = `Explain the clinical takeaways and key exam points from [Slide ${currentChunk.slide_number}] (${currentChunk.topic}).`;
    onAskAboutSlide?.(prompt);
    onClose();
  };

  return (
    <div
      className="modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="inspector-slide-title"
    >
      <div
        className="modal-container split-viewer-modal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="modal-header">
          <div className="modal-title-group">
            <span className="modal-badge">
              Slide {currentSlideNumber} of {totalSlides}
            </span>
            <h3 id="inspector-slide-title" className="modal-slide-topic">
              {currentChunk?.topic || `Slide ${currentSlideNumber}`}
            </h3>
          </div>

          <div className="modal-header-actions">
            {/* Mobile Tab Switcher */}
            <div className="mobile-view-tabs">
              <button
                type="button"
                className={`mobile-tab-btn ${mobileTab === "visual" ? "active" : ""}`}
                onClick={() => setMobileTab("visual")}
              >
                Slide
              </button>
              <button
                type="button"
                className={`mobile-tab-btn ${mobileTab === "details" ? "active" : ""}`}
                onClick={() => setMobileTab("details")}
              >
                Notes
              </button>
            </div>

            <button
              type="button"
              className="modal-close-btn"
              onClick={onClose}
              aria-label="Close inspector"
              title="Close (Esc)"
            >
              <IconX size={16} />
            </button>
          </div>
        </header>

        {/* Desktop Split-View Body */}
        <div className="split-viewer-body">
          {/* Left: 65% Dark Canvas Mat */}
          <div
            className={`canvas-pane ${mobileTab === "details" ? "mobile-hidden" : ""}`}
            ref={containerRef}
          >
            {/* Canvas Toolbar */}
            <div className="canvas-toolbar">
              <div className="zoom-controls">
                <button
                  type="button"
                  className="btn-zoom"
                  onClick={() => setZoomScale((z) => Math.max(0.6, z - 0.2))}
                  title="Zoom Out"
                >
                  −
                </button>
                <span className="zoom-label">{Math.round(zoomScale * 100)}%</span>
                <button
                  type="button"
                  className="btn-zoom"
                  onClick={() => setZoomScale((z) => Math.min(2.0, z + 0.2))}
                  title="Zoom In"
                >
                  +
                </button>
                {zoomScale !== 1 && (
                  <button
                    type="button"
                    className="btn-zoom-reset"
                    onClick={() => setZoomScale(1)}
                  >
                    Reset
                  </button>
                )}
              </div>

              <div className="canvas-nav-controls">
                <button
                  type="button"
                  className="btn-canvas-nav"
                  onClick={handlePrev}
                  disabled={currentSlideNumber <= 1}
                  title="Previous Slide (←)"
                >
                  <IconChevronLeft size={16} />
                </button>
                <span className="canvas-page-counter">
                  {currentSlideNumber} / {totalSlides}
                </span>
                <button
                  type="button"
                  className="btn-canvas-nav"
                  onClick={handleNext}
                  disabled={currentSlideNumber >= totalSlides}
                  title="Next Slide (→)"
                >
                  <IconChevronRight size={16} />
                </button>
              </div>
            </div>

            {/* Dark Slate Mat */}
            <div className="canvas-mat">
              {loadingPdf && (
                <div className="viewer-msg">Loading offline lecture canvas...</div>
              )}
              {renderingPage && (
                <div className="viewer-spinner">
                  Rendering slide {currentSlideNumber}...
                </div>
              )}
              {pdfError && (
                <div className="alert alert-error">
                  {pdfError}. Viewing lecture text on the right.
                </div>
              )}
              <canvas ref={canvasRef} className="slide-canvas" />
            </div>
          </div>

          {/* Right: 35% Slide Clinical Details */}
          <div className={`details-pane ${mobileTab === "visual" ? "mobile-hidden-on-small" : ""}`}>
            <div className="details-pane-content">
              {/* Slide Topic Header */}
              <div className="details-header-card">
                <span className="details-kicker">Clinical Topic</span>
                <h4 className="details-topic-title">{currentChunk?.topic}</h4>
              </div>

              {/* High-Yield Summary */}
              <div className="details-section">
                <h5 className="details-section-heading">
                  <IconSparkles size={14} /> High-Yield Summary
                </h5>
                <p className="details-summary-text">{currentChunk?.summary}</p>
              </div>

              {/* Key Medical Terms */}
              {currentChunk?.keywords && currentChunk.keywords.length > 0 && (
                <div className="details-section">
                  <h5 className="details-section-heading">Key Terms</h5>
                  <div className="details-keywords-wrap">
                    {currentChunk.keywords.map((kw) => (
                      <span key={kw} className="keyword-tag">
                        {kw}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Collapsible Verbatim Text */}
              <div className="details-section">
                <button
                  type="button"
                  className="btn-verbatim-toggle"
                  onClick={() => setShowVerbatim((v) => !v)}
                >
                  <IconBookOpen size={14} />
                  <span>
                    {showVerbatim ? "Hide Verbatim Text" : "Show Verbatim Slide Text"}
                  </span>
                </button>
                {showVerbatim && (
                  <pre className="details-verbatim-block">
                    {currentChunk?.raw_text || currentChunk?.summary || "No verbatim text recorded."}
                  </pre>
                )}
              </div>
            </div>

            {/* Bottom Action: Ask about this slide */}
            <div className="details-pane-footer">
              <button
                type="button"
                className="btn btn-primary btn-block"
                onClick={handleAsk}
              >
                <IconSearch size={15} />
                <span>Ask about Slide {currentSlideNumber}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer Navigation */}
        <footer className="modal-footer split-viewer-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={handlePrev}
            disabled={currentSlideNumber <= 1}
          >
            <IconChevronLeft size={16} /> Prev Slide
          </button>
          <div className="modal-counter">
            Slide <strong>{currentSlideNumber}</strong> of {totalSlides}
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleNext}
            disabled={currentSlideNumber >= totalSlides}
          >
            Next Slide <IconChevronRight size={16} />
          </button>
        </footer>
      </div>
    </div>
  );
}
