import { describe, it, expect } from "vitest";
import {
  parseQuizVerdictAndExplanation,
  gradeOfflineAnswerStream,
  buildSlideIndex,
  BOILERPLATE_TOPIC_REGEX,
} from "../services/hybridStudy";
import { splitRawTextToPages } from "../services/slideCompiler";
import type { QuizQuestion, SlideChunk } from "../types/study";

describe("parseQuizVerdictAndExplanation", () => {
  it("correctly parses CORRECT verdict and cleans redundant labels", () => {
    const raw = `CORRECT
Result: Correct. According to [Slide 5], the blood pressure goal is < 150/90 mmHg for patients aged 60 and older.`;
    const res = parseQuizVerdictAndExplanation(raw);
    expect(res.verdict).toBe("CORRECT");
    expect(res.explanation).toContain("According to [Slide 5]");
    expect(res.explanation).not.toContain("Result: Correct.");
  });

  it("correctly parses PARTIALLY_CORRECT verdict", () => {
    const raw = `PARTIALLY_CORRECT
Verdict: Partially Correct - You noted ototoxicity, but missed hyperuricemia and hypokalemia from [Slide 15].`;
    const res = parseQuizVerdictAndExplanation(raw);
    expect(res.verdict).toBe("PARTIALLY_CORRECT");
    expect(res.explanation).toContain("You noted ototoxicity");
    expect(res.explanation).not.toContain("Verdict: Partially Correct");
  });

  it("correctly defaults to INCORRECT when answer is wrong", () => {
    const raw = `INCORRECT
Beta blockers are contraindicated with verapamil due to additive AV nodal blockade [Slide 36].`;
    const res = parseQuizVerdictAndExplanation(raw);
    expect(res.verdict).toBe("INCORRECT");
    expect(res.explanation).toContain("[Slide 36]");
  });

  it("handles malformed line 1 gracefully without crashing", () => {
    const raw = `Something totally unexpected without standard verdict token.
Consult [Slide 40].`;
    const res = parseQuizVerdictAndExplanation(raw);
    expect(res.verdict).toBe("INCORRECT");
    expect(res.explanation).toContain("[Slide 40]");
  });
});

describe("gradeOfflineAnswerStream fast-path", () => {
  const dummySlide: SlideChunk = {
    id: "chunk-24",
    slide_number: 24,
    topic: "Beta Blockers Discontinuation",
    summary: "Non-selective beta blockers must be tapered over 2 weeks to avoid rebound tachycardia, severe hypertension, and myocardial ischemia.",
    raw_text: "Abrupt cessation of beta blockers can provoke severe angina or myocardial infarction. Always taper over a 14-day (2 week) interval.",
    keywords: ["beta blockers", "taper", "2 weeks", "rebound"],
  };

  const dummyQuiz: QuizQuestion = {
    question: "How long should beta blockers be tapered when discontinuing, and what risks occur with abrupt cessation?",
    sourceSlide: dummySlide,
    inferenceSource: "ON_DEVICE",
  };

  it("evaluates empty answers as strictly INCORRECT while teaching the student with citations", async () => {
    const grade = await gradeOfflineAnswerStream(dummyQuiz, "   ");
    expect(grade.verdict).toBe("INCORRECT");
    expect(grade.feedback).toContain("[Slide 24]");
    expect(grade.feedback).toContain("Beta Blockers Discontinuation");
    expect(grade.feedback).toContain("2 weeks");
  });

  it("evaluates 'i don't know' answers as INCORRECT with the clinical summary", async () => {
    const grade = await gradeOfflineAnswerStream(dummyQuiz, "I don't know");
    expect(grade.verdict).toBe("INCORRECT");
    expect(grade.feedback).toContain("[Slide 24]");
    expect(grade.feedback).toContain("Clinical Summary:");
    expect(grade.feedback).toContain("2 weeks");
  });

  it("evaluates 'pass' or 'skip' or 'unsure' as INCORRECT with clinical excerpt", async () => {
    const grade = await gradeOfflineAnswerStream(dummyQuiz, "unsure");
    expect(grade.verdict).toBe("INCORRECT");
    expect(grade.feedback).toContain("[Slide 24]");
  });
});

describe("MiniSearch indexing and grounding", () => {
  const slides: SlideChunk[] = [
    {
      id: "s-5",
      slide_number: 5,
      topic: "JNC 8 Hypertension Guidelines",
      summary: "BP goal is < 150/90 for age >= 60. First line drugs for Black patients are CCB or thiazide diuretic.",
      raw_text: "JNC 8 Guidelines: In patients aged >= 60, BP target < 150/90 mmHg. In Black population, initial antihypertensive therapy should include a thiazide-type diuretic or CCB.",
      keywords: ["JNC 8", "CCB", "thiazide", "150/90"],
    },
    {
      id: "s-15",
      slide_number: 15,
      topic: "Loop Diuretics Adverse Effects",
      summary: "Adverse effects include electrolyte loss (Na, K, Ca, Mg), ototoxicity, and hyperuricemia. Caution with aminoglycosides.",
      raw_text: "Furosemide side effects: Hypokalemia, hyponatremia, hypomagnesemia, hypocalcemia. Ototoxicity increased with aminoglycoside antibiotics.",
      keywords: ["furosemide", "ototoxicity", "aminoglycosides", "electrolytes"],
    },
    {
      id: "s-46",
      slide_number: 46,
      topic: "Sodium Nitroprusside Toxicity",
      summary: "Monitor BP continuously (every 5-15 mins). Watch for cyanide toxicity (lactic acidosis) and thiocyanate toxicity (hyperreflexia, psychosis).",
      raw_text: "Sodium nitroprusside requires arterial line monitoring. Cyanide toxicity presents with severe metabolic lactic acidosis. Thiocyanate toxicity presents with tinnitus, hyperreflexia, and confusion.",
      keywords: ["sodium nitroprusside", "cyanide", "thiocyanate", "lactic acidosis"],
    },
  ];

  it("indexes slides and retrieves the exact top slide for JNC 8", () => {
    const index = buildSlideIndex(slides);
    const results = index.search("JNC 8 BP goal for patients 60 and older", {
      prefix: true,
      fuzzy: 0.2,
      boost: { topic: 3, keywords: 2, summary: 1.5, raw_text: 1 },
    });

    expect(results.length).toBeGreaterThan(0);
    expect(Number(results[0].slide_number)).toBe(5);
  });

  it("retrieves the exact slide for sodium nitroprusside cyanide toxicity", () => {
    const index = buildSlideIndex(slides);
    const results = index.search("sodium nitroprusside cyanide toxicity lactic acidosis", {
      prefix: true,
      fuzzy: 0.2,
      boost: { topic: 3, keywords: 2, summary: 1.5, raw_text: 1 },
    });

    expect(results.length).toBeGreaterThan(0);
    expect(Number(results[0].slide_number)).toBe(46);
  });
});

describe("splitRawTextToPages", () => {
  it("splits text with explicit Slide markers into distinct pages", () => {
    const raw = `Slide 1: Pharmacology Intro
Welcome to the course.

Slide 2: Antihypertensives
ACE inhibitors block conversion of angiotensin I to II.

Slide 3: ARBs
Angiotensin receptor blockers do not increase bradykinin.`;

    const pages = splitRawTextToPages(raw);
    expect(pages.length).toBe(3);
    expect(pages[0].pageNumber).toBe(1);
    expect(pages[0].text).toContain("Pharmacology Intro");
    expect(pages[1].pageNumber).toBe(2);
    expect(pages[1].text).toContain("ACE inhibitors");
    expect(pages[2].pageNumber).toBe(3);
    expect(pages[2].text).toContain("ARBs");
  });

  it("splits continuous text without slide markers into chunks", () => {
    const continuous = "This is a clinical lecture note that goes on with a lot of medical text. ".repeat(30);
    const pages = splitRawTextToPages(continuous);
    expect(pages.length).toBeGreaterThanOrEqual(1);
  });
});

describe("BOILERPLATE_TOPIC_REGEX", () => {
  it("identifies boilerplate non-clinical slides", () => {
    expect(BOILERPLATE_TOPIC_REGEX.test("Course Title and Welcome")).toBe(true);
    expect(BOILERPLATE_TOPIC_REGEX.test("Table of Contents")).toBe(true);
    expect(BOILERPLATE_TOPIC_REGEX.test("References & Further Reading")).toBe(true);
    expect(BOILERPLATE_TOPIC_REGEX.test("Faculty Disclosure & Copyright")).toBe(true);
  });

  it("does not match clinical topics", () => {
    expect(BOILERPLATE_TOPIC_REGEX.test("Beta Blockers in Heart Failure")).toBe(false);
    expect(BOILERPLATE_TOPIC_REGEX.test("Verapamil and Diltiazem")).toBe(false);
    expect(BOILERPLATE_TOPIC_REGEX.test("Loop Diuretics")).toBe(false);
  });
});
