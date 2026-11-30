import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import MiniSearch from "minisearch";
import { askGroundedQuestionStream, buildSlideIndex, BOILERPLATE_TOPIC_REGEX } from "../services/hybridStudy";
import type { GroundedAnswer, InferenceSourceLabel, SlideChunk, StudyPack } from "../types/study";
import {
  IconSearch,
  IconCpu,
  IconCloud,
  IconFileText,
  IconAlertCircle,
} from "./Icons";

interface QAPanelProps {
  pack: StudyPack;
  onOpenSlide?: (slideNumber: number) => void;
  isNanoActive?: boolean;
  initialQuestion?: string;
}

function renderTextWithCitations(
  text: string,
  onOpenSlide?: (slideNum: number) => void
): React.ReactNode {
  if (!onOpenSlide) return text;

  const regex = /\[Slide\s+(\d+)\]/gi;
  const parts: (string | React.ReactNode)[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const slideNum = parseInt(match[1], 10);
    parts.push(
      <button
        key={`cite-${match.index}`}
        type="button"
        className="citation-pill"
        onClick={() => onOpenSlide(slideNum)}
        title={`Click to inspect Slide ${slideNum}`}
      >
        [Slide {slideNum}]
      </button>
    );
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

export function QAPanel({ pack, onOpenSlide, isNanoActive, initialQuestion }: QAPanelProps) {
  const [question, setQuestion] = useState(initialQuestion || "");
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [streamingSource, setStreamingSource] = useState<InferenceSourceLabel>("ON_DEVICE");
  const [answer, setAnswer] = useState<GroundedAnswer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const indexRef = useRef<MiniSearch<SlideChunk> | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (initialQuestion) {
      setQuestion(initialQuestion);
    }
  }, [initialQuestion]);

  useEffect(() => {
    indexRef.current = buildSlideIndex(pack.slides);
  }, [pack]);

  // Derive 3 diverse, clinically natural questions from top non-boilerplate slides
  const starterPrompts = useMemo(() => {
    const teaching = pack.slides.filter(
      (s) =>
        !BOILERPLATE_TOPIC_REGEX.test(s.topic.trim()) &&
        s.topic.trim().length > 4 &&
        (s.raw_text?.trim().length || 0) > 40
    );
    const chosen = teaching.slice(0, 3);
    const templates = [
      (topic: string) => `Summarize key takeaways and concepts from ${topic}.`,
      (topic: string) => `What mechanisms, facts, or guidelines are covered in ${topic}?`,
      (topic: string) => `What high-yield exam points are found in ${topic}?`,
    ];

    return chosen.map((s, idx) => {
      const topicClean = s.topic
        .replace(/^(Slide\s+\d+:?|Lecture:?)\s*/i, "")
        .replace(/\b\d{1,2}\/\d{1,2}\/\d{2,4}\b/g, "")
        .replace(/\b\d+\s*\/\s*\d+\b/g, "")
        .replace(/README\.md/gi, "")
        .trim();
      const prompt = templates[idx % templates.length](topicClean || `Slide ${s.slide_number}`);
      const shortTopic = topicClean.length > 28 ? topicClean.slice(0, 25) + "..." : topicClean;
      return {
        slideNum: s.slide_number,
        topic: topicClean,
        prompt,
        shortLabel: shortTopic ? `Key points: ${shortTopic}` : `Slide ${s.slide_number} summary`,
      };
    });
  }, [pack.slides]);

  const handleCancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
  }, []);

  const handleAsk = useCallback(async () => {
    if (!question.trim() || !indexRef.current) return;
    setLoading(true);
    setError(null);
    setStreamingText("");
    setAnswer(null);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const result = await askGroundedQuestionStream(
        pack,
        indexRef.current,
        question.trim(),
        (textSoFar, source) => {
          setStreamingText(textSoFar);
          setStreamingSource(source);
        },
        abortController.signal
      );
      setAnswer(result);
    } catch (err: unknown) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        (err instanceof Error &&
          (err.name === "AbortError" ||
            err.message.toLowerCase().includes("aborted") ||
            err.message.toLowerCase().includes("cancelled")))
      ) {
        console.log("Q&A generation cancelled by user.");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to answer question.");
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [question, pack]);

  // Modern Web Guidance: IME-safe submission
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      if (e.nativeEvent.isComposing || e.keyCode === 229) {
        return;
      }
      e.preventDefault();
      void handleAsk();
    }
  };

  const citedCount = answer ? answer.citedSlideNumbers.length : 0;

  return (
    <section className="qa-workspace-stage">
      <div className="qa-thread-container">
        {/* Intro Banner for Empty State */}
        {!loading && !answer && (
          <div className="qa-empty-hero">
            <h3 className="qa-hero-title">
              <span className="qa-hero-desktop">Ask anything from {pack.title}</span>
              <span className="qa-hero-mobile">Ask Grounded Questions</span>
            </h3>
            <p className="qa-hero-subtitle">
              Every answer cites exact slides with 1-tap visual verification.
            </p>

            {starterPrompts.length > 0 && (
              <div className="starter-prompts-grid">
                {starterPrompts.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="starter-prompt-card"
                    onClick={() => {
                      setQuestion(item.prompt);
                    }}
                    title={`Click to ask: ${item.prompt}`}
                  >
                    <div className="starter-card-meta">
                      <span className="starter-card-pill">Slide {item.slideNum}</span>
                      <span className="starter-card-topic">{item.topic || `Slide ${item.slideNum}`}</span>
                    </div>
                    <span className="starter-card-prompt">{item.prompt}</span>
                  </button>
                ))}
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

        {/* In-Flight Streaming State */}
        {loading && (
          <div className="answer-box streaming-box">
            <div className="answer-header">
              <span
                className={`source-badge source-${
                  streamingSource === "ON_DEVICE" ? "on_device" : "in_cloud"
                }`}
              >
                {streamingSource === "ON_DEVICE" ? (
                  <>
                    <IconCpu size={13} />
                    <span>On-Device · Gemini Nano</span>
                  </>
                ) : (
                  <>
                    <IconCloud size={13} />
                    <span>Cloud AI</span>
                  </>
                )}
              </span>
              <span className="streaming-indicator">
                <span className="status-dot streaming-dot" /> Generating answer...
              </span>
            </div>
            <div className="answer-text">
              {renderTextWithCitations(streamingText, onOpenSlide)}
              <span className="streaming-cursor" aria-hidden="true">
                ▍
              </span>
            </div>
          </div>
        )}

        {/* Completed Grounded Answer Card */}
        {!loading && answer && (
          <div className="answer-box">
            <div className="answer-header">
              <span
                className={`source-badge source-${
                  answer.inferenceSource === "ON_DEVICE" ? "on_device" : "in_cloud"
                }`}
              >
                {answer.inferenceSource === "ON_DEVICE" ? (
                  <>
                    <IconCpu size={13} />
                    <span>On-Device</span>
                  </>
                ) : (
                  <>
                    <IconCloud size={13} />
                    <span>Cloud AI</span>
                  </>
                )}
              </span>
              <span className="cited-count">
                {citedCount > 0
                  ? `${citedCount} slide${citedCount !== 1 ? "s" : ""} cited`
                  : "General overview"}
              </span>
            </div>
            <div className="answer-text">
              {renderTextWithCitations(answer.answer, onOpenSlide)}
            </div>
            {answer.citedSlides.length > 0 && (
              <div className="cited-slides-section">
                <span className="cited-slides-label">Cited Lecture Slides:</span>
                <div className="cited-slides-grid">
                  {answer.citedSlides.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      className="slide-chip-btn"
                      onClick={() => onOpenSlide?.(s.slide_number)}
                      title={`Open Slide ${s.slide_number} in Viewer`}
                    >
                      <IconFileText size={13} />
                      <span className="chip-slide-num">Slide {s.slide_number}:</span>
                      <span className="chip-slide-topic">{s.topic}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modern Unified Composer Bar */}
      <div className="qa-composer-wrapper">
        <div className="qa-composer-box">
          <textarea
            className="composer-textarea"
            placeholder="Ask any question about this lecture..."
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={handleKeyDown}
            rows={2}
            disabled={loading}
          />
          <div className="composer-footer">
            <span className="composer-hint">
              Press <strong>Enter</strong> to send, <strong>Shift+Enter</strong> for newline
            </span>
            <div className="composer-actions">
              {loading ? (
                <button
                  type="button"
                  className="btn-composer-submit btn-composer-cancel"
                  onClick={handleCancel}
                  title="Stop generation"
                >
                  ⏹ Stop
                </button>
              ) : (
                <button
                  type="button"
                  className="btn-composer-submit btn-composer-primary"
                  onClick={() => void handleAsk()}
                  disabled={!question.trim()}
                >
                  <IconSearch size={14} />
                  <span className="composer-btn-desktop">{isNanoActive ? "⚡ Ask Offline" : "☁ Ask (Cloud)"}</span>
                  <span className="composer-btn-mobile">{isNanoActive ? "⚡ Ask" : "☁ Ask"}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
