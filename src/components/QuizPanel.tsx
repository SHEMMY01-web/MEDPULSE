import React, { useCallback, useRef, useState } from "react";
import { generateOfflineQuizStream, gradeOfflineAnswerStream } from "../services/hybridStudy";
import type { QuizGrade, QuizQuestion, StudyPack } from "../types/study";
import {
  IconBrain,
  IconCpu,
  IconCloud,
  IconFileText,
  IconCheckCircle,
  IconAlertCircle,
  IconXCircle,
  IconBookOpen,
  IconSparkles,
} from "./Icons";

interface QuizPanelProps {
  pack: StudyPack;
  onOpenSlide?: (slideNumber: number) => void;
  isNanoActive?: boolean;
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

function maskVerdictTokenInStreaming(raw: string): string {
  const lines = raw.split("\n");
  if (lines.length > 1) {
    if (/^(CORRECT|PARTIALLY_CORRECT|INCORRECT|PARTIALLY CORRECT)/i.test(lines[0].trim())) {
      return lines.slice(1).join("\n").trimStart();
    }
  } else if (/^(CORRECT|PARTIALLY_CORRECT|INCORRECT|PARTIALLY CORRECT)/i.test(lines[0].trim())) {
    return "";
  }
  return raw;
}

export function QuizPanel({ pack, onOpenSlide, isNanoActive }: QuizPanelProps) {
  const [quiz, setQuiz] = useState<QuizQuestion | null>(null);
  const [studentAnswer, setStudentAnswer] = useState("");
  const [grade, setGrade] = useState<QuizGrade | null>(null);

  const [loading, setLoading] = useState(false);
  const [grading, setGrading] = useState(false);
  const [streamingText, setStreamingText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleCancel = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    setGrading(false);
  }, []);

  const handleGenerate = useCallback(async () => {
    setLoading(true);
    setError(null);
    setQuiz(null);
    setGrade(null);
    setStudentAnswer("");
    setStreamingText("");

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const q = await generateOfflineQuizStream(
        pack,
        (textSoFar) => {
          setStreamingText(textSoFar);
        },
        abortController.signal
      );
      setQuiz(q);
    } catch (err: unknown) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        (err instanceof Error &&
          (err.name === "AbortError" ||
            err.message.toLowerCase().includes("aborted") ||
            err.message.toLowerCase().includes("cancelled")))
      ) {
        console.log("Quiz generation cancelled by user.");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to generate question.");
    } finally {
      setLoading(false);
      abortControllerRef.current = null;
    }
  }, [pack]);

  const handleGrade = useCallback(async () => {
    if (!quiz) return;
    setGrading(true);
    setError(null);
    setGrade(null);
    setStreamingText("");

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const result = await gradeOfflineAnswerStream(
        quiz,
        studentAnswer,
        (textSoFar) => {
          setStreamingText(maskVerdictTokenInStreaming(textSoFar));
        },
        abortController.signal
      );
      setGrade(result);
    } catch (err: unknown) {
      if (
        (err instanceof DOMException && err.name === "AbortError") ||
        (err instanceof Error &&
          (err.name === "AbortError" ||
            err.message.toLowerCase().includes("aborted") ||
            err.message.toLowerCase().includes("cancelled")))
      ) {
        console.log("Grading cancelled by user.");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to grade answer.");
    } finally {
      setGrading(false);
      abortControllerRef.current = null;
    }
  }, [quiz, studentAnswer]);

  // Instant instructive reveal fallback — triggers instant explanation citing [Slide X]
  const handleReveal = useCallback(async () => {
    if (!quiz) return;
    setGrading(true);
    setError(null);
    setGrade(null);
    setStudentAnswer("I don't know (revealed)");

    try {
      const result = await gradeOfflineAnswerStream(quiz, "I don't know");
      setGrade(result);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to reveal answer.");
    } finally {
      setGrading(false);
    }
  }, [quiz]);

  return (
    <section className="quiz-focus-stage">
      {/* Stage Header - only show when in-flight or question active */}
      {(quiz || loading) && (
        <div className="quiz-stage-header">
          <div className="quiz-stage-title-group">
            <h3 className="quiz-stage-title">Clinical Viva Question</h3>
            <span className="quiz-stage-badge">
              {isNanoActive ? (
                <>
                  <IconCpu size={12} /> On-Device
                </>
              ) : (
                <>
                  <IconCloud size={12} /> Cloud AI
                </>
              )}
            </span>
          </div>

          <div className="quiz-stage-actions">
            {loading ? (
              <button
                type="button"
                className="btn btn-secondary btn-cancel"
                onClick={handleCancel}
              >
                ⏹ Stop
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary"
                onClick={handleGenerate}
                disabled={grading}
              >
                <IconSparkles size={15} />
                <span>Next Question</span>
              </button>
            )}
          </div>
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

      {/* Empty State before any question is generated */}
      {!loading && !quiz && (
        <div className="quiz-empty-card">
          <div className="quiz-empty-icon">
            <IconBrain size={36} />
          </div>
          <h4>Practice Active Clinical Recall</h4>
          <p>
            Generate high-yield clinical questions from <strong>{pack.title}</strong>. Test your knowledge from memory before inspecting slide references.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-generate-quiz"
            onClick={handleGenerate}
          >
            <IconSparkles size={16} /> Start Viva Practice
          </button>
        </div>
      )}

      {/* Streaming Generation State */}
      {loading && (
        <div className="quiz-card quiz-card-streaming">
          <div className="quiz-card-header">
            <span className="quiz-generating-indicator">
              <span className="status-dot streaming-dot" /> Formulating Clinical Question...
            </span>
          </div>
          <p className="quiz-vignette-text">
            {streamingText}
            <span className="streaming-cursor" aria-hidden="true">
              ▍
            </span>
          </p>
        </div>
      )}

      {/* Active Question & Answer Workflow */}
      {!loading && quiz && (
        <div className="quiz-active-stack">
          {/* Clinical Vignette Question Card */}
          <div className="quiz-card quiz-question-card">
            <div className="quiz-card-header">
              <span className="quiz-card-kicker">Clinical Vignette</span>
            </div>
            <p className="quiz-vignette-text">{quiz.question}</p>
          </div>

          {/* Student Answer Composer */}
          <div className="quiz-answer-card">
            <textarea
              className="quiz-answer-textarea"
              placeholder="Type your clinical answer, key thresholds, drug choices, or mechanisms here..."
              value={studentAnswer}
              onChange={(e) => setStudentAnswer(e.target.value)}
              rows={3}
              disabled={grading}
            />

            <div className="quiz-actions-row">
              {grading ? (
                <button
                  type="button"
                  className="btn btn-secondary btn-cancel"
                  onClick={handleCancel}
                >
                  ⏹ Stop Grading
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary btn-reveal"
                    onClick={() => void handleReveal()}
                    disabled={grading}
                    title="Reveal clinical answer from lecture without penalty"
                  >
                    <IconBookOpen size={15} />
                    <span>Reveal Answer</span>
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-check"
                    onClick={() => void handleGrade()}
                    disabled={!studentAnswer.trim()}
                  >
                    <IconCheckCircle size={15} />
                    <span>Check Answer</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Grading Streaming State */}
          {grading && (
            <div className="grade-card grade-card-streaming">
              <div className="grade-header">
                <span className="grade-eval-title">
                  <span className="status-dot streaming-dot" /> Evaluating clinical answer...
                </span>
              </div>
              <p className="grade-streaming-text">
                {streamingText}
                <span className="streaming-cursor" aria-hidden="true">
                  ▍
                </span>
              </p>
            </div>
          )}

          {/* Completed Grade & Feedback */}
          {!grading && grade && (
            <div className={`grade-card grade-card-${grade.verdict.toLowerCase()}`}>
              <div className="grade-header">
                <div className="verdict-container">
                  {grade.verdict === "CORRECT" && (
                    <span className="verdict-pill verdict-correct">
                      <IconCheckCircle size={15} /> Correct
                    </span>
                  )}
                  {grade.verdict === "PARTIALLY_CORRECT" && (
                    <span className="verdict-pill verdict-partial">
                      <IconAlertCircle size={15} /> Partially Correct
                    </span>
                  )}
                  {grade.verdict === "INCORRECT" && (
                    <span className="verdict-pill verdict-incorrect">
                      <IconXCircle size={15} /> Incorrect
                    </span>
                  )}
                </div>
              </div>
              <div className="grade-feedback-text">
                {renderTextWithCitations(grade.feedback, onOpenSlide)}
              </div>
              <div className="grade-source-footer">
                <button
                  type="button"
                  className="btn-open-source-slide"
                  onClick={() => onOpenSlide?.(quiz.sourceSlide.slide_number)}
                  title={`Open Slide ${quiz.sourceSlide.slide_number}`}
                >
                  <IconFileText size={15} />
                  <span>
                    Open Slide {quiz.sourceSlide.slide_number}: {quiz.sourceSlide.topic} →
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
