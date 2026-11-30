import { useCallback, useEffect, useState } from "react";
import { NanoModelButton, type NanoAvailability } from "./components/NanoModelButton";
import { SetupWizardModal } from "./components/SetupWizardModal";
import { UploadPanel } from "./components/UploadPanel";
import { PackViewer } from "./components/PackViewer";
import { QAPanel } from "./components/QAPanel";
import { QuizPanel } from "./components/QuizPanel";
import { SlideViewerModal } from "./components/SlideViewerModal";
import { savePack, listPacks, deletePack } from "./services/storage";
import type { StudyPack } from "./types/study";
import {
  IconSearch,
  IconBrain,
  IconLayers,
  IconUpload,
  IconTrash,
  IconFileText,
  IconHelpCircle,
  IconX,
} from "./components/Icons";
import "./App.css";

export function App() {
  const [activePack, setActivePack] = useState<StudyPack | null>(null);
  const [savedPacks, setSavedPacks] = useState<StudyPack[]>([]);
  const [tab, setTab] = useState<"qa" | "quiz" | "slides">("qa");
  const [nanoStatus, setNanoStatus] = useState<NanoAvailability>("checking");
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [viewerSlideNumber, setViewerSlideNumber] = useState<number | null>(null);
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [showSetupModal, setShowSetupModal] = useState<boolean>(false);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [prefilledQuestion, setPrefilledQuestion] = useState<string>("");

  const refreshPacks = useCallback(async () => {
    try {
      const rawPacks = await listPacks();
      // Filter out any legacy sample pack so workspace is purely user decks
      const packs = rawPacks.filter((p) => p.id !== "sample-antimicrobial-pharma");
      setSavedPacks(packs);
      return packs;
    } catch (err) {
      console.warn("Failed to list packs from IndexedDB:", err);
      return [];
    }
  }, []);

  // Initial load: list stored packs or start clean (no auto-seeding sample decks)
  useEffect(() => {
    let mounted = true;
    async function init() {
      const rawPacks = await listPacks().catch(() => []);
      const packs = rawPacks.filter((p) => p.id !== "sample-antimicrobial-pharma");
      if (!mounted) return;
      setSavedPacks(packs);

      const lastId = localStorage.getItem("medpulse_last_pack");
      const target = (lastId && packs.find((p) => p.id === lastId)) || packs[0] || null;
      if (target) {
        setActivePack(target);
      } else {
        setActivePack(null);
      }
    }
    void init();
    return () => {
      mounted = false;
    };
  }, []);

  const handleCompiled = useCallback(
    async (pack: StudyPack) => {
      await savePack(pack);
      setActivePack(pack);
      setTab("qa");
      setShowUploadModal(false);
      setSidebarOpen(false);
      localStorage.setItem("medpulse_last_pack", pack.id);
      await refreshPacks();
    },
    [refreshPacks]
  );

  const handleSelectPack = (pack: StudyPack) => {
    setActivePack(pack);
    setTab("qa");
    setSidebarOpen(false);
    localStorage.setItem("medpulse_last_pack", pack.id);
  };

  const handleDeletePack = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deletePack(id);
    if (localStorage.getItem("medpulse_last_pack") === id) {
      localStorage.removeItem("medpulse_last_pack");
    }
    const updated = await refreshPacks();
    if (activePack?.id === id) {
      setActivePack(updated[0] || null);
    }
  };

  const handleNanoStatusChange = useCallback((status: NanoAvailability) => {
    setNanoStatus(status);
  }, []);

  const handleAskAboutSlide = (prompt: string) => {
    setPrefilledQuestion(prompt);
    setTab("qa");
  };

  const isNanoActive = nanoStatus === "available";
  const showFallbackNotice =
    !bannerDismissed && (nanoStatus === "unavailable" || nanoStatus === "unsupported");

  return (
    <div className="app-shell">
      {/* Top Clinical Navigation Bar */}
      <header className="app-header">
        <div className="header-left">
          <button
            type="button"
            className="mobile-sidebar-toggle"
            onClick={() => setSidebarOpen((prev) => !prev)}
            aria-label="Toggle study packs sidebar"
          >
            <IconLayers size={20} />
          </button>
          <div className="brand">
            <div className="brand-mark" aria-hidden="true">
              Rx
            </div>
            <div>
              <div className="brand-title-row">
                <h1 className="brand-title">MedPulse</h1>
              </div>
            </div>
          </div>
        </div>

        <div className="header-controls">
          <NanoModelButton
            onStatusChange={handleNanoStatusChange}
            onOpenSetup={() => setShowSetupModal(true)}
          />
          <button
            type="button"
            className="btn-header-help"
            onClick={() => setShowSetupModal(true)}
            title="How Offline AI Works & Setup Guide"
            aria-label="Setup guide"
          >
            <IconHelpCircle size={18} />
          </button>
        </div>
      </header>

      {/* Slim Info Strip for Unsupported / Offline Setup */}
      {showFallbackNotice && (
        <div className="slim-info-strip" role="status">
          <span className="slim-info-text">
            Cloud fallback active · Switch to Chrome Desktop 139+ for zero-data offline AI
          </span>
          <div className="slim-info-actions">
            <button
              type="button"
              className="btn-link-setup"
              onClick={() => setShowSetupModal(true)}
            >
              Setup Guide
            </button>
            <button
              type="button"
              className="btn-dismiss-strip"
              onClick={() => setBannerDismissed(true)}
              aria-label="Dismiss notice"
            >
              <IconX size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Full-Viewport Workspace Container */}
      <div className="workspace-container">
        {/* Left Sidebar: Study Decks */}
        <aside className={`workspace-sidebar ${sidebarOpen ? "sidebar-mobile-open" : ""}`}>
          <div className="sidebar-mobile-header">
            <div className="sidebar-mobile-title">
              <IconLayers size={16} />
              <span>Study Decks</span>
            </div>
            <button
              type="button"
              className="sidebar-close-btn"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
            >
              <IconX size={18} />
            </button>
          </div>

          <div className="sidebar-top-action">
            <button
              type="button"
              className="btn btn-primary btn-block btn-upload-cta"
              onClick={() => {
                setShowUploadModal(true);
                setSidebarOpen(false);
              }}
            >
              <IconUpload size={16} />
              <span>+ Upload Lecture PDF</span>
            </button>
          </div>

          <div className="sidebar-section">
            <div className="sidebar-header-row">
              <span className="sidebar-title">
                Study Packs ({savedPacks.length})
              </span>
            </div>

            <div className="packs-list">
              {savedPacks.length > 0 ? (
                savedPacks.map((pack) => {
                  const isSelected = activePack?.id === pack.id;
                  return (
                    <div
                      key={pack.id}
                      className={`pack-card ${isSelected ? "pack-card-active" : ""}`}
                      onClick={() => handleSelectPack(pack)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleSelectPack(pack);
                        }
                      }}
                    >
                      <div className="pack-card-main">
                        <div className="pack-card-title">{pack.title}</div>
                        <div className="pack-card-meta">
                          <span className="pack-meta-pill">
                            {pack.slides.length} slides
                          </span>
                          {pack.hasPdf && (
                            <span className="pack-meta-pill pack-meta-pdf">
                              <IconFileText size={11} /> PDF
                            </span>
                          )}
                        </div>
                      </div>
                      {savedPacks.length > 1 && (
                        <button
                          type="button"
                          className="btn-pack-delete"
                          onClick={(e) => void handleDeletePack(pack.id, e)}
                          title="Delete deck from local storage"
                          aria-label={`Delete ${pack.title}`}
                        >
                          <IconTrash size={13} />
                        </button>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="sidebar-empty-hint">
                  No decks saved offline yet. Upload a lecture PDF to start.
                </div>
              )}
            </div>
          </div>

          {/* Minimalist Storage Counter at Bottom */}
          <div className="sidebar-footer">
            <span className="storage-summary-text">
              Storage: {savedPacks.length} deck{savedPacks.length !== 1 ? "s" : ""} offline
            </span>
          </div>
        </aside>

        {/* Mobile drawer backdrop */}
        {sidebarOpen && (
          <div
            className="sidebar-backdrop"
            onClick={() => setSidebarOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* Right Main Column: Study Workspace */}
        <main className="workspace-main">
          {activePack ? (
            <>
              {/* Attached Deck Header & Underline Tabs */}
              <div className="active-deck-bar">
                <div className="active-deck-info">
                  <h2 className="active-deck-title">{activePack.title}</h2>
                  <div className="active-deck-tags">
                    <span className="badge-deck-stat">
                      {activePack.slides.length} slides
                    </span>
                    {activePack.hasPdf && (
                      <span className="badge-deck-pdf">
                        <IconFileText size={12} />
                        <span className="pdf-tag-text">Offline PDF Canvas</span>
                        <span className="pdf-tag-short">PDF</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Attached Bottom-Border Navigation Tabs */}
                <div className="study-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "qa"}
                    className={`study-tab-btn ${tab === "qa" ? "study-tab-active" : ""}`}
                    onClick={() => setTab("qa")}
                  >
                    <IconSearch size={15} />
                    <span className="tab-label-desktop">Ask &amp; Verify</span>
                    <span className="tab-label-mobile">Ask</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "quiz"}
                    className={`study-tab-btn ${tab === "quiz" ? "study-tab-active" : ""}`}
                    onClick={() => setTab("quiz")}
                  >
                    <IconBrain size={15} />
                    <span className="tab-label-desktop">Viva Quiz</span>
                    <span className="tab-label-mobile">Quiz</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={tab === "slides"}
                    className={`study-tab-btn ${tab === "slides" ? "study-tab-active" : ""}`}
                    onClick={() => setTab("slides")}
                  >
                    <IconLayers size={15} />
                    <span className="tab-label-desktop">Browse Slides ({activePack.slides.length})</span>
                    <span className="tab-label-mobile">Slides ({activePack.slides.length})</span>
                  </button>
                </div>
              </div>

              {/* Tab Panels: Mounted with CSS display to preserve in-flight state */}
              <div
                className="tab-panel-container"
                style={{ display: tab === "qa" ? "block" : "none" }}
              >
                <QAPanel
                  key={activePack.id}
                  pack={activePack}
                  onOpenSlide={(num) => setViewerSlideNumber(num)}
                  isNanoActive={isNanoActive}
                  initialQuestion={prefilledQuestion}
                />
              </div>

              <div
                className="tab-panel-container"
                style={{ display: tab === "quiz" ? "block" : "none" }}
              >
                <QuizPanel
                  key={activePack.id}
                  pack={activePack}
                  onOpenSlide={(num) => setViewerSlideNumber(num)}
                  isNanoActive={isNanoActive}
                />
              </div>

              <div
                className="tab-panel-container"
                style={{ display: tab === "slides" ? "block" : "none" }}
              >
                <PackViewer
                  key={activePack.id}
                  pack={activePack}
                  onOpenSlide={(num) => setViewerSlideNumber(num)}
                />
              </div>
            </>
          ) : (
            <div className="empty-workspace-state">
              <div className="empty-state-icon">
                <IconLayers size={36} />
              </div>
              <h3>No Lecture Selected</h3>
              <p>Upload a lecture PDF to begin offline clinical study and viva practice.</p>
              <div className="empty-state-actions">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setShowUploadModal(true)}
                >
                  <IconUpload size={16} /> Upload Lecture PDF
                </button>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Upload & Auto-Compile Modal */}
      {showUploadModal && (
        <div
          className="modal-backdrop"
          onClick={() => setShowUploadModal(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="modal-container upload-modal-container"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-header">
              <div className="modal-title-group">
                <span className="modal-badge">Lecture Upload</span>
                <h3 className="modal-slide-topic">Upload MBBS Lecture PDF</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowUploadModal(false)}
                title="Close (Esc)"
              >
                <IconX size={16} />
              </button>
            </div>
            <div className="modal-body">
              <UploadPanel onCompiled={handleCompiled} />
            </div>
          </div>
        </div>
      )}

      {/* Gemini Nano Setup Wizard Modal */}
      <SetupWizardModal
        isOpen={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        onStatusChange={handleNanoStatusChange}
      />

      {/* Offline Split-View Slide Inspector Modal */}
      {viewerSlideNumber !== null && activePack && (
        <SlideViewerModal
          pack={activePack}
          currentSlideNumber={viewerSlideNumber}
          onClose={() => setViewerSlideNumber(null)}
          onNavigate={(num) => setViewerSlideNumber(num)}
          onAskAboutSlide={handleAskAboutSlide}
        />
      )}
    </div>
  );
}

export default App;
