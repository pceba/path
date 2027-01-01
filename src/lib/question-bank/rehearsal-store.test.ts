import { afterEach, describe, expect, it, vi } from "vitest";
import {
  countByQuestionStatus,
  formatRehearsalScore,
  getQuestionPracticeServerSnapshot,
  getQuestionPracticeSnapshot,
  getReadinessSummary,
  isQuestionBookmarked,
  isQuestionNeedsReview,
  isQuestionPracticed,
  matchesQuestionStatus,
  MAX_OUTLINE_LENGTH,
  parseQuestionPractice,
  QUESTION_PRACTICE_EVENT,
  QUESTION_PRACTICE_KEY,
  REVIEW_SCORE_THRESHOLD,
  saveQuestionOutline,
  saveQuestionPractice,
  subscribeQuestionPractice,
  toggleQuestionBookmark,
} from "./rehearsal-store";

function installMockWindow() {
  const store = new Map<string, string>();
  const listeners = new Map<string, Set<(e: Event) => void>>();

  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
    addEventListener: (type: string, cb: (e: Event) => void) => {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(cb);
    },
    removeEventListener: (type: string, cb: (e: Event) => void) => {
      listeners.get(type)?.delete(cb);
    },
    dispatchEvent: (event: Event) => {
      listeners.get(event.type)?.forEach((cb) => cb(event));
      return true;
    },
  });

  return { store };
}

afterEach(() => {
  if (typeof window !== "undefined") {
    window.localStorage.removeItem(QUESTION_PRACTICE_KEY);
    getQuestionPracticeSnapshot();
  }
  vi.unstubAllGlobals();
});

describe("rehearsal-store sanitization and formatting", () => {
  it("handles null, corrupted JSON and malformed records without throwing", () => {
    expect(parseQuestionPractice(null)).toEqual({});
    expect(parseQuestionPractice("{broken")).toEqual({});
    expect(parseQuestionPractice("[]")).toEqual({});

    const raw = JSON.stringify({
      "tecnica-dcf": {
        avgScore: 99,
        scores: { precision: 4, razonamiento: 5, claridad: 8, bad: 0 },
        practicedAt: "2026-12-28T10:00:00.000Z",
        attempts: 2,
      },
      "invalid-date": {
        avgScore: 4,
        scores: { precision: 4 },
        practicedAt: "not-a-date",
        attempts: 1,
      },
      "empty-scores": {
        avgScore: 4,
        scores: {},
        practicedAt: "2026-12-28T10:00:00.000Z",
        attempts: 1,
      },
    });

    const parsed = parseQuestionPractice(raw);
    expect(Object.keys(parsed)).toEqual(["tecnica-dcf"]);
    expect(parsed["tecnica-dcf"]).toEqual({
      avgScore: 4.7,
      scores: { precision: 4, razonamiento: 5, claridad: 5 },
      practicedAt: "2026-12-28T10:00:00.000Z",
      attempts: 2,
    });
  });

  it("formats scores with a Spanish decimal comma", () => {
    expect(formatRehearsalScore(4.25)).toBe("4,3");
    expect(formatRehearsalScore(4)).toBe("4,0");
  });
});

describe("rehearsal-store SSR and browser persistence", () => {
  it("returns safe empty snapshots during SSR", () => {
    expect(typeof window).toBe("undefined");
    expect(getQuestionPracticeServerSnapshot()).toEqual({});
    expect(getQuestionPracticeSnapshot()).toEqual({});
    const unsub = subscribeQuestionPractice(() => {});
    expect(() => unsub()).not.toThrow();
    expect(saveQuestionPractice("tecnica-dcf", {})).toBeNull();
  });

  it("persists self-assessments, increments attempts and emits custom events", () => {
    const { store } = installMockWindow();
    const onEvent = vi.fn();
    const unsub = subscribeQuestionPractice(onEvent);
    const customSpy = vi.fn();
    window.addEventListener(QUESTION_PRACTICE_EVENT, customSpy);

    const first = saveQuestionPractice(
      "tecnica-dcf",
      { precision: 4, razonamiento: 4, claridad: 5, honestidad: 4 },
      new Date("2026-12-28T10:00:00.000Z"),
    );
    expect(first).toEqual({
      avgScore: 4.3,
      scores: { precision: 4, razonamiento: 4, claridad: 5, honestidad: 4 },
      practicedAt: "2026-12-28T10:00:00.000Z",
      attempts: 1,
    });
    expect(store.has(QUESTION_PRACTICE_KEY)).toBe(true);
    expect(onEvent).toHaveBeenCalledTimes(1);
    expect(customSpy).toHaveBeenCalledTimes(1);

    const second = saveQuestionPractice(
      "tecnica-dcf",
      { precision: 5, razonamiento: 5, claridad: 4, honestidad: 4 },
      new Date("2026-12-28T11:00:00.000Z"),
    );
    expect(second?.attempts).toBe(2);
    expect(second?.avgScore).toBe(4.5);
    expect(getQuestionPracticeSnapshot()["tecnica-dcf"]?.attempts).toBe(2);

    unsub();
  });

  it("toggles independent bookmarks, preserves them across rehearsal saves, and cleans up unbookmarked entries", () => {
    const { store } = installMockWindow();
    const onEvent = vi.fn();
    const unsub = subscribeQuestionPractice(onEvent);

    // Bookmark an unpracticed question
    expect(toggleQuestionBookmark("caso-rentabilidad-panaderias")).toBe(true);
    expect(getQuestionPracticeSnapshot()["caso-rentabilidad-panaderias"]).toEqual({
      bookmarked: true,
    });
    expect(
      isQuestionBookmarked(getQuestionPracticeSnapshot()["caso-rentabilidad-panaderias"]),
    ).toBe(true);
    expect(isQuestionPracticed(getQuestionPracticeSnapshot()["caso-rentabilidad-panaderias"])).toBe(
      false,
    );

    // Rehearsing a bookmarked question keeps its bookmark flag
    const saved = saveQuestionPractice(
      "caso-rentabilidad-panaderias",
      { estructura: 3, calculo: 3, sintesis: 3, comunicacion: 3 },
      new Date("2026-12-28T12:00:00.000Z"),
    );
    expect(saved?.bookmarked).toBe(true);
    expect(getQuestionPracticeSnapshot()["caso-rentabilidad-panaderias"]?.bookmarked).toBe(true);

    // Unbookmarking a practiced question keeps its practice scores intact
    expect(toggleQuestionBookmark("caso-rentabilidad-panaderias")).toBe(false);
    expect(getQuestionPracticeSnapshot()["caso-rentabilidad-panaderias"]).toEqual({
      avgScore: 3,
      scores: { estructura: 3, calculo: 3, sintesis: 3, comunicacion: 3 },
      practicedAt: "2026-12-28T12:00:00.000Z",
      attempts: 1,
    });

    // Unbookmarking a bookmarked-only question removes the empty entry
    expect(toggleQuestionBookmark("comportamiento-equipo")).toBe(true);
    expect(toggleQuestionBookmark("comportamiento-equipo")).toBe(false);
    expect(getQuestionPracticeSnapshot()["comportamiento-equipo"]).toBeUndefined();
    expect(store.has(QUESTION_PRACTICE_KEY)).toBe(true);
    expect(onEvent).toHaveBeenCalledTimes(5);

    unsub();
  });

  it("handles bookmarked-only entries and storage quota errors gracefully", () => {
    const raw = JSON.stringify({
      "only-bookmarked": { bookmarked: true },
      "bookmarked-bad-practice": { bookmarked: true, scores: {}, practicedAt: "bad" },
      "practiced-and-bookmarked": {
        scores: { a: 3, b: 4 },
        practicedAt: "2026-12-28T10:00:00.000Z",
        attempts: 1,
        bookmarked: true,
      },
      "bookmarked-false-empty": { bookmarked: false },
    });

    const parsed = parseQuestionPractice(raw);
    expect(parsed).toEqual({
      "only-bookmarked": { bookmarked: true },
      "bookmarked-bad-practice": { bookmarked: true },
      "practiced-and-bookmarked": {
        avgScore: 3.5,
        scores: { a: 3, b: 4 },
        practicedAt: "2026-12-28T10:00:00.000Z",
        attempts: 1,
        bookmarked: true,
      },
    });

    // Simulate private-browsing / QuotaExceededError on localStorage
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("SecurityError");
        },
        setItem: () => {
          throw new Error("QuotaExceededError");
        },
        removeItem: () => {
          throw new Error("SecurityError");
        },
      },
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => true,
    });

    expect(() => getQuestionPracticeSnapshot()).not.toThrow();
    expect(() => toggleQuestionBookmark("tecnica-dcf")).not.toThrow();
    expect(toggleQuestionBookmark("tecnica-dcf")).toBe(false);
    vi.unstubAllGlobals();
  });
});

describe("status filtering and readiness summary", () => {
  it("applies the < 3.5 review threshold and computes counts scoped to the subset", () => {
    expect(REVIEW_SCORE_THRESHOLD).toBe(3.5);

    const map = parseQuestionPractice(
      JSON.stringify({
        q1: {
          scores: { a: 3, b: 3, c: 4 }, // avg 3.3 -> Por repasar
          practicedAt: "2026-12-28T10:00:00.000Z",
          attempts: 1,
        },
        q2: {
          scores: { a: 3, b: 4 }, // avg 3.5 -> Ensayada, NOT Por repasar
          practicedAt: "2026-12-28T10:00:00.000Z",
          attempts: 1,
          bookmarked: true,
        },
        q3: {
          bookmarked: true, // Sin ensayar + Guardadas
        },
      }),
    );

    const subset = ["q1", "q2", "q3", "q4"];

    expect(isQuestionNeedsReview(map.q1)).toBe(true);
    expect(isQuestionNeedsReview(map.q2)).toBe(false);
    expect(isQuestionNeedsReview(map.q3)).toBe(false);

    expect(subset.filter((id) => matchesQuestionStatus(id, "todas", map))).toEqual([
      "q1",
      "q2",
      "q3",
      "q4",
    ]);
    expect(subset.filter((id) => matchesQuestionStatus(id, "sin-ensayar", map))).toEqual([
      "q3",
      "q4",
    ]);
    expect(subset.filter((id) => matchesQuestionStatus(id, "por-repasar", map))).toEqual(["q1"]);
    expect(subset.filter((id) => matchesQuestionStatus(id, "ensayadas", map))).toEqual([
      "q1",
      "q2",
    ]);
    expect(subset.filter((id) => matchesQuestionStatus(id, "guardadas", map))).toEqual([
      "q2",
      "q3",
    ]);

    expect(countByQuestionStatus(subset, map)).toEqual({
      todas: 4,
      "sin-ensayar": 2,
      "por-repasar": 1,
      ensayadas: 2,
      guardadas: 2,
    });

    expect(getReadinessSummary(subset, map)).toEqual({
      total: 4,
      practiced: 2,
      needsReview: 1,
      bookmarked: 2,
      percent: 50,
    });

    expect(getReadinessSummary([], map)).toEqual({
      total: 0,
      practiced: 0,
      needsReview: 0,
      bookmarked: 0,
      percent: 0,
    });
  });
});

describe("rehearsal-store outline persistence", () => {
  it("parses valid outlines, truncates oversized text, drops non-strings, and accepts legacy records", () => {
    expect(MAX_OUTLINE_LENGTH).toBe(4000);
    const oversized = `  ${"a".repeat(MAX_OUTLINE_LENGTH + 250)}  `;

    const parsed = parseQuestionPractice(
      JSON.stringify({
        "legacy-practiced": {
          scores: { estructura: 4 },
          practicedAt: "2026-12-28T10:00:00.000Z",
          attempts: 1,
        },
        "outline-only": {
          outline: "  1. Contexto\n2. Acción\n3. Resultado  ",
        },
        "outline-oversized": {
          outline: oversized,
        },
        "outline-non-string": {
          outline: 12345,
        },
        "practiced-bad-outline": {
          scores: { claridad: 5 },
          practicedAt: "2026-12-28T11:00:00.000Z",
          attempts: 2,
          outline: { nested: true },
        },
        "bookmarked-with-outline": {
          bookmarked: true,
          outline: "Abrir con la tesis en 30 s",
        },
      }),
    );

    expect(parsed["legacy-practiced"]).toEqual({
      avgScore: 4,
      scores: { estructura: 4 },
      practicedAt: "2026-12-28T10:00:00.000Z",
      attempts: 1,
    });
    expect(parsed["outline-only"]).toEqual({
      outline: "1. Contexto\n2. Acción\n3. Resultado",
    });
    expect(parsed["outline-oversized"]?.outline).toHaveLength(MAX_OUTLINE_LENGTH);
    expect(parsed["outline-non-string"]).toBeUndefined();
    expect(parsed["practiced-bad-outline"]).toEqual({
      avgScore: 5,
      scores: { claridad: 5 },
      practicedAt: "2026-12-28T11:00:00.000Z",
      attempts: 2,
    });
    expect(parsed["bookmarked-with-outline"]).toEqual({
      bookmarked: true,
      outline: "Abrir con la tesis en 30 s",
    });
    expect(isQuestionPracticed(parsed["outline-only"])).toBe(false);
    expect(isQuestionBookmarked(parsed["outline-only"])).toBe(false);
  });

  it("saves outline-only entries, preserves outlines across bookmark toggles, and deletes empty entries on clear", () => {
    installMockWindow();

    const saved = saveQuestionOutline("fit-por-que-consultoria", "  Punto 1 y punto 2  ");
    expect(saved).toBe("Punto 1 y punto 2");
    expect(getQuestionPracticeSnapshot()["fit-por-que-consultoria"]).toEqual({
      outline: "Punto 1 y punto 2",
    });

    // Bookmarking and unbookmarking preserves the outline
    expect(toggleQuestionBookmark("fit-por-que-consultoria")).toBe(true);
    expect(getQuestionPracticeSnapshot()["fit-por-que-consultoria"]).toEqual({
      outline: "Punto 1 y punto 2",
      bookmarked: true,
    });
    expect(toggleQuestionBookmark("fit-por-que-consultoria")).toBe(false);
    expect(getQuestionPracticeSnapshot()["fit-por-que-consultoria"]).toEqual({
      outline: "Punto 1 y punto 2",
    });

    // Clearing an outline on an unpracticed, unbookmarked question removes the entry
    expect(saveQuestionOutline("fit-por-que-consultoria", "   ")).toBeNull();
    expect(getQuestionPracticeSnapshot()["fit-por-que-consultoria"]).toBeUndefined();

    // Truncates oversized outlines on save
    const truncated = saveQuestionOutline("fit-liderazgo", "x".repeat(MAX_OUTLINE_LENGTH + 50));
    expect(truncated).toHaveLength(MAX_OUTLINE_LENGTH);
    expect(getQuestionPracticeSnapshot()["fit-liderazgo"]?.outline).toHaveLength(
      MAX_OUTLINE_LENGTH,
    );
  });

  it("saves, preserves, and clears outlines in saveQuestionPractice and keeps them when unbookmarking practiced questions", () => {
    installMockWindow();

    const first = saveQuestionPractice(
      "tecnica-dcf",
      { precision: 4, claridad: 5 },
      new Date("2026-12-28T10:00:00.000Z"),
      "  Proyectar FCF, descontar al WACC y sumar valor terminal.  ",
    );
    expect(first?.outline).toBe("Proyectar FCF, descontar al WACC y sumar valor terminal.");

    // Omitting outline argument preserves the existing outline
    const second = saveQuestionPractice(
      "tecnica-dcf",
      { precision: 5, claridad: 5 },
      new Date("2026-12-28T11:00:00.000Z"),
    );
    expect(second?.outline).toBe("Proyectar FCF, descontar al WACC y sumar valor terminal.");

    // Bookmark then unbookmark keeps both scores and outline
    expect(toggleQuestionBookmark("tecnica-dcf")).toBe(true);
    expect(toggleQuestionBookmark("tecnica-dcf")).toBe(false);
    expect(getQuestionPracticeSnapshot()["tecnica-dcf"]?.outline).toBe(
      "Proyectar FCF, descontar al WACC y sumar valor terminal.",
    );

    // Passing empty outline explicitly clears it while keeping scores
    const third = saveQuestionPractice(
      "tecnica-dcf",
      { precision: 5, claridad: 5 },
      new Date("2026-12-28T12:00:00.000Z"),
      "",
    );
    expect(third?.outline).toBeUndefined();
    expect(getQuestionPracticeSnapshot()["tecnica-dcf"]?.outline).toBeUndefined();
  });
});
