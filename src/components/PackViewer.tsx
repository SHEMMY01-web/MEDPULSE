import { useMemo, useState } from "react";
import type { StudyPack } from "../types/study";
import { IconLayers, IconSearch, IconFileText } from "./Icons";

interface PackViewerProps {
  pack: StudyPack;
  onOpenSlide?: (slideNumber: number) => void;
}

export function PackViewer({ pack, onOpenSlide }: PackViewerProps) {
  const [filterQuery, setFilterQuery] = useState("");

  const filteredSlides = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    if (!q) return pack.slides;
    return pack.slides.filter((s) => {
      return (
        s.topic.toLowerCase().includes(q) ||
        s.summary.toLowerCase().includes(q) ||
        (s.keywords && s.keywords.some((k) => k.toLowerCase().includes(q))) ||
        (s.raw_text && s.raw_text.toLowerCase().includes(q))
      );
    });
  }, [pack.slides, filterQuery]);

  return (
    <section className="pack-browser-stage">
      {/* Top Search & Filter Toolbar */}
      <div className="pack-browser-toolbar">
        <div className="search-input-box">
          <IconSearch size={16} className="search-icon" />
          <input
            type="text"
            className="browser-search-input"
            placeholder="Search slides by topic or keyword..."
            value={filterQuery}
            onChange={(e) => setFilterQuery(e.target.value)}
          />
          {filterQuery && (
            <button
              type="button"
              className="btn-clear-search"
              onClick={() => setFilterQuery("")}
              aria-label="Clear filter"
            >
              ×
            </button>
          )}
        </div>
        <div className="browser-counter-pill">
          {filteredSlides.length === pack.slides.length
            ? `${pack.slides.length} slides`
            : `${filteredSlides.length} / ${pack.slides.length}`}
        </div>
      </div>

      {/* Responsive Slides Grid */}
      {filteredSlides.length > 0 ? (
        <div className="slides-grid">
          {filteredSlides.map((slide) => (
            <div
              key={slide.id}
              className="slide-card slide-card-interactive"
              onClick={() => onOpenSlide?.(slide.slide_number)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onOpenSlide?.(slide.slide_number);
                }
              }}
            >
              <div className="slide-card-top-row">
                <span className="slide-card-badge">Slide {slide.slide_number}</span>
                <span className="slide-view-pill">
                  <IconFileText size={12} /> Inspect
                </span>
              </div>
              <h4 className="slide-card-topic">{slide.topic}</h4>
              <p className="slide-card-summary">{slide.summary}</p>
              {slide.keywords && slide.keywords.length > 0 && (
                <div className="slide-card-keywords">
                  {slide.keywords.slice(0, 3).map((kw) => (
                    <span key={kw} className="keyword-tag">
                      {kw}
                    </span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div className="no-matches-card">
          <IconLayers size={28} />
          <p>No slides match &ldquo;{filterQuery}&rdquo;</p>
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => setFilterQuery("")}
          >
            Show All Slides
          </button>
        </div>
      )}
    </section>
  );
}
