import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CATEGORY_LABELS,
  checkAnswer,
  clampQuestionElapsedMs,
  computeAveragePaceSeconds,
  DIFFICULTY_OPTIONS,
  DRILL_CATEGORIES,
  EMPTY_MATH_DRILL_RECORD,
  findWeakestSprintCategory,
  formatMathSprintShareText,
  formatPaceSeconds,
  formatSpanishNumber,
  generateNextQuestion,
  generateQuestion,
  isDrillCategory,
  loadMathDrillRecord,
  MATH_DRILL_KEY,
  MAX_QUESTION_ELAPSED_MS,
  parseMathDrillRecord,
  parseSpanishNumber,
  saveMathDrillRecord,
  sortSprintAttemptsForReview,
  updateMathDrillRecord,
  type DrillCategory,
  type DrillDifficulty,
  type DrillQuestion,
  type SprintAttempt,
} from "./math-drill";

const CATEGORIES: readonly DrillCategory[] = ["margenes", "crecimiento", "breakeven", "estimacion"];

describe("math-drill generator", () => {
  it("is deterministic for a given mode and seed", () => {
    for (const mode of DRILL_CATEGORIES.map((c) => c.id)) {
      const a = generateQuestion(mode, 42);
      const b = generateQuestion(mode, 42);
      expect(a).toEqual(b);
    }
  });

  it("generates finite, clean, valid questions across 100 seeds for every category", () => {
    for (const category of CATEGORIES) {
      const ids = new Set<string>();
      for (let seed = 1; seed <= 100; seed++) {
        const q = generateQuestion(category, seed);
        expect(q.category).toBe(category);
        expect(q.categoryLabel).toBe(CATEGORY_LABELS[category]);
        expect(q.id.length).toBeGreaterThan(3);
        expect(q.prompt.length).toBeGreaterThan(20);
        expect(q.unit.length).toBeGreaterThan(0);
        expect(q.shortcut.length).toBeGreaterThan(15);
        expect(q.formula.length).toBeGreaterThan(5);
        expect(Number.isFinite(q.exactAnswer)).toBe(true);
        expect(Number.isNaN(q.exactAnswer)).toBe(false);
        expect(q.exactAnswer).toBeGreaterThan(0);
        // Clean mental numbers: at most 2 decimal places.
        expect(Math.abs(Math.round(q.exactAnswer * 100) - q.exactAnswer * 100)).toBeLessThan(1e-6);
        expect(q.tolerancePct).toBeGreaterThan(0);
        expect(q.tolerancePct).toBeLessThanOrEqual(0.05);
        // Guard against banned punctuation in generated copy.
        expect(`${q.prompt} ${q.shortcut} ${q.formula}`).not.toMatch(/[—·]/);
        ids.add(q.id);
      }
      // Every category should produce meaningful variety across 100 seeds.
      expect(ids.size).toBeGreaterThanOrEqual(10);
    }
  });

  it("covers all four categories in mixto mode across 100 seeds", () => {
    const seen = new Set<DrillCategory>();
    for (let seed = 1; seed <= 100; seed++) {
      const q = generateQuestion("mixto", seed);
      seen.add(q.category);
      expect(Number.isFinite(q.exactAnswer)).toBe(true);
    }
    expect(seen.size).toBe(4);
  });

  it("avoids repeating the immediate previous question", () => {
    for (const category of CATEGORIES) {
      const first = generateQuestion(category, 7);
      const next = generateNextQuestion(category, first.id, 7);
      expect(next.id).not.toBe(first.id);
      expect(next.category).toBe(category);
    }
  });
});

describe("parseSpanishNumber", () => {
  it("parses Spanish decimal commas and English decimal dots", () => {
    expect(parseSpanishNumber("7,2")).toBe(7.2);
    expect(parseSpanishNumber("7.2")).toBe(7.2);
    expect(parseSpanishNumber("0,5")).toBe(0.5);
    expect(parseSpanishNumber("0.125")).toBe(0.125);
    expect(parseSpanishNumber("-12,25")).toBe(-12.25);
    expect(parseSpanishNumber("+15")).toBe(15);
  });

  it("parses thousand separators in Spanish, English and space formats", () => {
    expect(parseSpanishNumber("4.000")).toBe(4000);
    expect(parseSpanishNumber("12.500")).toBe(12500);
    expect(parseSpanishNumber("1.200.000")).toBe(1200000);
    expect(parseSpanishNumber("1.250,5")).toBe(1250.5);
    expect(parseSpanishNumber("1,250.5")).toBe(1250.5);
    expect(parseSpanishNumber("1,200,000")).toBe(1200000);
    expect(parseSpanishNumber("4 000")).toBe(4000);
    expect(parseSpanishNumber("1 250 000,5")).toBe(1250000.5);
  });

  it("strips spaces and trailing % or € symbols", () => {
    expect(parseSpanishNumber("  15 % ")).toBe(15);
    expect(parseSpanishNumber("15%")).toBe(15);
    expect(parseSpanishNumber("7,2 €")).toBe(7.2);
    expect(parseSpanishNumber("7,2€")).toBe(7.2);
    expect(parseSpanishNumber("- 12,5 %")).toBe(-12.5);
  });

  it("returns null for empty or invalid input", () => {
    for (const bad of [
      "",
      "   ",
      "abc",
      "%",
      "€",
      "1.2.3",
      "12,,3",
      "1.25,5",
      "1,25.5",
      "--5",
      "7,2 M€",
      "NaN",
      "Infinity",
    ]) {
      expect(parseSpanishNumber(bad), bad).toBeNull();
    }
  });
});

describe("formatSpanishNumber", () => {
  it("formats integers, decimals and thousands cleanly in Spanish", () => {
    expect(formatSpanishNumber(7.2)).toBe("7,2");
    expect(formatSpanishNumber(4000)).toBe("4.000");
    expect(formatSpanishNumber(1250.5)).toBe("1.250,5");
    expect(formatSpanishNumber(15)).toBe("15");
    expect(formatSpanishNumber(-12.5)).toBe("-12,5");
    expect(formatSpanishNumber(0)).toBe("0");
  });
});

describe("checkAnswer", () => {
  const exactQuestion: DrillQuestion = {
    id: "test-exact",
    category: "margenes",
    categoryLabel: "Márgenes",
    prompt: "48 M€ × 15 %",
    unit: "M€",
    exactAnswer: 7.2,
    tolerancePct: 0.005,
    shortcut: "10 % + 5 % = 4,8 + 2,4 = 7,2 M€",
    formula: "48 × 15 % = 7,2 M€",
  };

  const approxQuestion: DrillQuestion = {
    id: "test-approx",
    category: "estimacion",
    categoryLabel: "Estimación",
    prompt: "20 M × 30 % × 10 € × 12",
    unit: "M€",
    exactAnswer: 720,
    tolerancePct: 0.02,
    shortcut: "6 M × 120 € = 720 M€",
    formula: "20 M × 30 % × 120 € = 720 M€",
  };

  it("grades exact answers in Spanish and English notation", () => {
    expect(checkAnswer(exactQuestion, "7,2")).toEqual({
      valid: true,
      correct: true,
      close: false,
      userValue: 7.2,
      diffPct: 0,
    });
    expect(checkAnswer(exactQuestion, "7.2 €")).toEqual({
      valid: true,
      correct: true,
      close: false,
      userValue: 7.2,
      diffPct: 0,
    });
  });

  it("accepts approximations inside tolerancePct as correct and close", () => {
    const res = checkAnswer(approxQuestion, "710");
    expect(res.valid).toBe(true);
    expect(res.correct).toBe(true);
    expect(res.close).toBe(true);
    expect(res.userValue).toBe(710);
    expect(res.diffPct).toBeCloseTo(10 / 720, 4);
  });

  it("flags near misses just outside tolerancePct as not correct yet close", () => {
    const res = checkAnswer(approxQuestion, "700");
    expect(res.valid).toBe(true);
    expect(res.correct).toBe(false);
    expect(res.close).toBe(true);
    expect(res.userValue).toBe(700);
  });

  it("marks distant answers as incorrect and not close", () => {
    const res = checkAnswer(approxQuestion, "500");
    expect(res.valid).toBe(true);
    expect(res.correct).toBe(false);
    expect(res.close).toBe(false);
  });

  it("handles invalid input gracefully", () => {
    expect(checkAnswer(exactQuestion, "no sé")).toEqual({
      valid: false,
      correct: false,
      close: false,
      userValue: null,
      diffPct: null,
    });
  });
});

describe("math-drill difficulty levels", () => {
  it("preserves exact default entrevista output when difficulty is omitted", () => {
    for (const mode of DRILL_CATEGORIES.map((c) => c.id)) {
      expect(generateQuestion(mode, 101)).toEqual(generateQuestion(mode, 101, "entrevista"));
      const first = generateQuestion(mode, 101);
      expect(generateNextQuestion(mode, first.id, 101)).toEqual(
        generateNextQuestion(mode, first.id, 101, "entrevista"),
      );
    }
  });

  it("generates clean, valid questions across base, entrevista and experto difficulties", () => {
    const difficulties: readonly DrillDifficulty[] = DIFFICULTY_OPTIONS.map((d) => d.id);
    expect(difficulties).toEqual(["base", "entrevista", "experto"]);

    for (const difficulty of difficulties) {
      for (const category of CATEGORIES) {
        const ids = new Set<string>();
        for (let seed = 1; seed <= 60; seed++) {
          const q = generateQuestion(category, seed, difficulty);
          expect(q.category).toBe(category);
          expect(Number.isFinite(q.exactAnswer)).toBe(true);
          expect(q.exactAnswer).toBeGreaterThan(0);
          expect(Math.abs(Math.round(q.exactAnswer * 100) - q.exactAnswer * 100)).toBeLessThan(
            1e-6,
          );
          expect(`${q.prompt} ${q.shortcut} ${q.formula}`).not.toMatch(/[—·]/);
          ids.add(q.id);
        }
        expect(ids.size, `${difficulty}:${category}`).toBeGreaterThanOrEqual(8);
      }
    }
  });
});

describe("math-drill local persistence and share formatter", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("sanitizes malformed or out-of-range persisted records safely", () => {
    expect(parseMathDrillRecord(null)).toEqual(EMPTY_MATH_DRILL_RECORD);
    expect(parseMathDrillRecord("{broken")).toEqual(EMPTY_MATH_DRILL_RECORD);
    expect(parseMathDrillRecord("[]")).toEqual(EMPTY_MATH_DRILL_RECORD);
    expect(
      parseMathDrillRecord(
        JSON.stringify({
          bestStreak: 7.9,
          bestSprintScore: -3,
          totalAttempted: 10,
          totalCorrect: 25,
        }),
      ),
    ).toEqual({
      bestStreak: 7,
      bestSprintScore: 0,
      totalAttempted: 10,
      totalCorrect: 10,
    });
  });

  it("updates personal bests monotonically and saves/loads safely across SSR and browser", () => {
    expect(loadMathDrillRecord()).toEqual(EMPTY_MATH_DRILL_RECORD);
    expect(saveMathDrillRecord(EMPTY_MATH_DRILL_RECORD)).toBe(false);

    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
      },
    });

    let rec = updateMathDrillRecord(EMPTY_MATH_DRILL_RECORD, {
      attemptedDelta: 1,
      correctDelta: 1,
      streak: 4,
      sprintScore: 6,
    });
    rec = updateMathDrillRecord(rec, {
      attemptedDelta: 1,
      correctDelta: 0,
      streak: 2,
      sprintScore: 3,
    });

    expect(rec).toEqual({
      bestStreak: 4,
      bestSprintScore: 6,
      totalAttempted: 2,
      totalCorrect: 1,
    });
    expect(saveMathDrillRecord(rec)).toBe(true);
    expect(store.has(MATH_DRILL_KEY)).toBe(true);
    expect(loadMathDrillRecord()).toEqual(rec);
  });

  it("formats a plain-text contrarreloj share message without tracking parameters", () => {
    const text = formatMathSprintShareText({
      correct: 8,
      attempted: 10,
      bestStreak: 5,
      modeLabel: "Mixto",
      difficultyLabel: "Experto",
    });
    expect(text).toContain("contrarreloj de 60 s");
    expect(text).toContain("8/10 aciertos (80 %)");
    expect(text).toContain("Experto");
    expect(text).not.toMatch(/\bsprint\b/i);
    expect(text).not.toContain("utm_");
  });

  it("persists and sanitizes per-category stats while remaining backwards compatible with legacy records", () => {
    // Legacy record without byCategory parses cleanly.
    const legacy = parseMathDrillRecord(
      JSON.stringify({
        bestStreak: 5,
        bestSprintScore: 9,
        totalAttempted: 12,
        totalCorrect: 10,
      }),
    );
    expect(legacy).toEqual({
      bestStreak: 5,
      bestSprintScore: 9,
      totalAttempted: 12,
      totalCorrect: 10,
    });
    expect(legacy.byCategory).toBeUndefined();

    // Extended record sanitizes valid categories, clamps correct <= attempted, and ignores unknown/hostile keys.
    const extended = parseMathDrillRecord(
      JSON.stringify({
        bestStreak: 6,
        bestSprintScore: 10,
        totalAttempted: 15,
        totalCorrect: 12,
        byCategory: {
          margenes: { attempted: 5.7, correct: 9, totalMs: 24500.9 },
          breakeven: { attempted: 0, correct: 0, totalMs: 1000 },
          estimacion: { attempted: 3, correct: -1, totalMs: -50 },
          unknownCat: { attempted: 4, correct: 4, totalMs: 8000 },
          __proto__: { attempted: 9, correct: 9, totalMs: 1000 },
        },
      }),
    );
    expect(extended.byCategory).toEqual({
      margenes: { attempted: 5, correct: 5, totalMs: 24500 },
      estimacion: { attempted: 3, correct: 0, totalMs: 0 },
    });
  });

  it("accumulates per-category counters and clamps single-question durations against idle tabs", () => {
    expect(clampQuestionElapsedMs(-100)).toBe(0);
    expect(clampQuestionElapsedMs(Number.NaN)).toBe(0);
    expect(clampQuestionElapsedMs(4321.6)).toBe(4322);
    expect(clampQuestionElapsedMs(999_999)).toBe(MAX_QUESTION_ELAPSED_MS);

    let rec = updateMathDrillRecord(EMPTY_MATH_DRILL_RECORD, {
      attemptedDelta: 1,
      correctDelta: 1,
      streak: 1,
      category: "margenes",
      elapsedMs: 4200,
    });
    rec = updateMathDrillRecord(rec, {
      attemptedDelta: 1,
      correctDelta: 0,
      streak: 0,
      category: "margenes",
      elapsedMs: 999_999, // idle tab clamped to MAX_QUESTION_ELAPSED_MS
    });
    rec = updateMathDrillRecord(rec, {
      attemptedDelta: 1,
      correctDelta: 1,
      streak: 1,
      sprintScore: 2,
      category: "crecimiento",
      elapsedMs: 5500,
    });

    expect(rec.totalAttempted).toBe(3);
    expect(rec.totalCorrect).toBe(2);
    expect(rec.byCategory).toEqual({
      margenes: { attempted: 2, correct: 1, totalMs: 4200 + MAX_QUESTION_ELAPSED_MS },
      crecimiento: { attempted: 1, correct: 1, totalMs: 5500 },
    });
  });

  it("validates category slugs, formats average pace, sorts review items, and identifies weakest sprint category", () => {
    expect(isDrillCategory("margenes")).toBe(true);
    expect(isDrillCategory("breakeven")).toBe(true);
    expect(isDrillCategory("mixto")).toBe(false);
    expect(isDrillCategory(null)).toBe(false);

    expect(computeAveragePaceSeconds(12600, 3)).toBe(4.2);
    expect(computeAveragePaceSeconds(0, 0)).toBeNull();
    expect(formatPaceSeconds(4.2)).toBe("4,2 s");

    const baseAttempt = (overrides: Partial<SprintAttempt>): SprintAttempt => ({
      questionId: "q-1",
      prompt: "Pregunta de prueba",
      category: "margenes",
      categoryLabel: "Márgenes",
      unit: "M€",
      userValue: 10,
      exactAnswer: 10,
      verdict: "exact",
      correct: true,
      revealed: false,
      shortcut: "10 % + 5 %",
      formula: "100 × 10 % = 10",
      elapsedMs: 4000,
      ...overrides,
    });

    const attempts: SprintAttempt[] = [
      baseAttempt({ questionId: "q-ok-1", category: "margenes", correct: true, elapsedMs: 3000 }),
      baseAttempt({
        questionId: "q-wrong-1",
        category: "breakeven",
        categoryLabel: "Punto de equilibrio",
        userValue: 500,
        exactAnswer: 400,
        verdict: "wrong",
        correct: false,
        elapsedMs: 8000,
      }),
      baseAttempt({
        questionId: "q-rev-1",
        category: "breakeven",
        categoryLabel: "Punto de equilibrio",
        userValue: null,
        exactAnswer: 600,
        verdict: "revealed",
        correct: false,
        revealed: true,
        elapsedMs: 5000,
      }),
      baseAttempt({
        questionId: "q-ok-2",
        category: "crecimiento",
        categoryLabel: "Crecimiento",
        correct: true,
        elapsedMs: 4000,
      }),
    ];

    const sorted = sortSprintAttemptsForReview(attempts);
    expect(sorted.map((a) => a.questionId)).toEqual(["q-wrong-1", "q-rev-1", "q-ok-1", "q-ok-2"]);

    const weakest = findWeakestSprintCategory(attempts);
    expect(weakest).toEqual({
      category: "breakeven",
      label: "Punto de equilibrio",
      missed: 2,
      total: 2,
      accuracyPct: 0,
    });

    // Returns null when every sprint attempt was correct.
    expect(findWeakestSprintCategory([attempts[0]!, attempts[3]!])).toBeNull();
  });
});
