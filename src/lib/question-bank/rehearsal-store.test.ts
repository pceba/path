import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clearQuestionPractice,
  formatRehearsalScore,
  getQuestionPracticeServerSnapshot,
  getQuestionPracticeSnapshot,
  parseQuestionPractice,
  QUESTION_PRACTICE_EVENT,
  QUESTION_PRACTICE_KEY,
  saveQuestionPractice,
  subscribeQuestionPractice,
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
  vi.unstubAllGlobals();
  clearQuestionPractice();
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

    clearQuestionPractice("tecnica-dcf");
    expect(getQuestionPracticeSnapshot()).toEqual({});
    expect(store.has(QUESTION_PRACTICE_KEY)).toBe(false);
    unsub();
  });
});
