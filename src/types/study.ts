export interface SlideChunk {
  id: string;
  slide_number: number;
  topic: string;
  keywords: string[];
  summary: string;
  raw_text?: string;
}

export interface StudyPack {
  id: string;
  title: string;
  createdAt: string;
  sourceType: "pdf" | "text" | "sample";
  hasPdf?: boolean;
  slides: SlideChunk[];
}

export type InferenceSourceLabel = "ON_DEVICE" | "IN_CLOUD";

export interface GroundedAnswer {
  answer: string;
  inferenceSource: InferenceSourceLabel;
  citedSlides: SlideChunk[];
  citedSlideNumbers: number[];
}

export interface QuizQuestion {
  question: string;
  sourceSlide: SlideChunk;
  inferenceSource: InferenceSourceLabel;
}

export type QuizVerdict = "CORRECT" | "PARTIALLY_CORRECT" | "INCORRECT";

export interface QuizGrade {
  verdict: QuizVerdict;
  feedback: string;
  inferenceSource: InferenceSourceLabel;
}

export interface CompileProgress {
  stage: "extracting" | "compiling" | "saving" | "done";
  totalSlides: number;
  completedSlides: number;
  activeStart?: number;
  activeEnd?: number;
  percent: number;
  label: string;
}
