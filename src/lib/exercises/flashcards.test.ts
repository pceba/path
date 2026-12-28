import { afterEach, describe, expect, it, vi } from "vitest";
import { INDUSTRIES } from "../../../content/catalog";
import {
  applyCardRating,
  countMastered,
  EMPTY_FLASHCARD_STATE,
  FLASHCARD_INDUSTRIES,
  FLASHCARD_INDUSTRY_LABELS,
  FLASHCARDS,
  FLASHCARDS_EVENT,
  FLASHCARDS_KEY,
  getFlashcardsServerSnapshot,
  getFlashcardsSnapshot,
  nextCardQueue,
  parseFlashcardState,
  rateCard,
  resetFlashcards,
  subscribeFlashcards,
} from "./flashcards";

function installMockWindow() {
  const store = new Map<string, string>();
  const listeners = new Map<string, Set<(e: Event) => void>>();

  const mockWindow = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => {
        store.set(key, value);
      },
      removeItem: (key: string) => {
        store.delete(key);
      },
      clear: () => {
        store.clear();
      },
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
  };

  vi.stubGlobal("window", mockWindow);
  return { store, mockWindow };
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetFlashcards();
});

describe("flashcards dataset", () => {
  it("contains 42 unique cards with exactly 6 per industry across all 7 industries", () => {
    expect(FLASHCARDS).toHaveLength(42);
    expect(new Set(FLASHCARDS.map((c) => c.id)).size).toBe(42);

    const catalogSlugs = INDUSTRIES.map((i) => i.slug);
    expect(catalogSlugs).toHaveLength(7);

    for (const slug of catalogSlugs) {
      const byIndustry = FLASHCARDS.filter((c) => c.industry === slug);
      expect(byIndustry, slug).toHaveLength(6);
      for (const card of byIndustry) {
        expect(card.industryLabel).toBe(FLASHCARD_INDUSTRY_LABELS[slug]);
        expect(card.topic.trim().length).toBeGreaterThan(2);
        expect(card.question.trim().length).toBeGreaterThan(15);
        expect(card.answer.trim().length).toBeGreaterThan(30);
        expect(card.tip.trim().length).toBeGreaterThan(15);
      }
    }
  });

  it("uses clean Spanish punctuation with zero em dashes or middle dots", () => {
    const allCopy = [
      ...FLASHCARD_INDUSTRIES.map((i) => i.label),
      ...FLASHCARDS.flatMap((c) => [c.industryLabel, c.topic, c.question, c.answer, c.tip]),
    ];
    for (const text of allCopy) {
      expect(text, `banned punctuation in: ${text}`).not.toMatch(/[—·]/);
    }
  });
});

describe("Leitner progression and queue scheduling", () => {
  const now = 1_700_000_000_000;
  const day = 24 * 60 * 60 * 1000;
  const firstId = FLASHCARDS[0]!.id;
  const secondId = FLASHCARDS[1]!.id;

  it("advances boxes on good, holds/drops on hard, and resets to due immediately on again", () => {
    let state = applyCardRating(EMPTY_FLASHCARD_STATE, firstId, "good", now);
    expect(state[firstId]?.box).toBe(3);
    expect(state[firstId]?.dueAt).toBe(now + 3 * day);
    expect(countMastered(state)).toBe(1);

    state = applyCardRating(state, firstId, "good", now + 3 * day);
    expect(state[firstId]?.box).toBe(4);
    expect(state[firstId]?.dueAt).toBe(now + 10 * day);

    state = applyCardRating(state, firstId, "hard", now + 10 * day);
    expect(state[firstId]?.box).toBe(3);

    state = applyCardRating(state, firstId, "again", now + 11 * day);
    expect(state[firstId]?.box).toBe(1);
    expect(state[firstId]?.dueAt).toBe(now + 11 * day);
    expect(countMastered(state)).toBe(0);

    // Recovering from box 1 takes two good reviews to reach mastered (box 3).
    state = applyCardRating(state, firstId, "good", now + 11 * day);
    expect(state[firstId]?.box).toBe(2);
    expect(countMastered(state)).toBe(0);

    state = applyCardRating(state, firstId, "good", now + 12 * day);
    expect(state[firstId]?.box).toBe(3);
    expect(countMastered(state)).toBe(1);
  });

  it("orders due cards before unseen cards and filters future cards when dueOnly is true", () => {
    let state = applyCardRating(EMPTY_FLASHCARD_STATE, firstId, "good", now);
    state = applyCardRating(state, secondId, "again", now);

    const dueQueue = nextCardQueue(
      FLASHCARDS,
      state,
      { industry: "consultoria", dueOnly: true },
      now,
    );
    expect(dueQueue).toHaveLength(5);
    expect(dueQueue[0]?.id).toBe(secondId);
    expect(dueQueue.some((c) => c.id === firstId)).toBe(false);

    // Three days later, the mastered card becomes due again.
    const laterQueue = nextCardQueue(
      FLASHCARDS,
      state,
      { industry: "consultoria", dueOnly: true },
      now + 3 * day,
    );
    expect(laterQueue).toHaveLength(6);
    expect(laterQueue[0]?.id).toBe(secondId);
    expect(laterQueue[1]?.id).toBe(firstId);
  });

  it("supports string industry filters directly in nextCardQueue", () => {
    const bigLaw = nextCardQueue(FLASHCARDS, EMPTY_FLASHCARD_STATE, "big-law", now);
    expect(bigLaw).toHaveLength(6);
    expect(bigLaw.every((c) => c.industry === "big-law")).toBe(true);
  });
});

describe("corrupted JSON sanitization and SSR safety", () => {
  it("handles null, malformed JSON, arrays and invalid entries safely", () => {
    expect(parseFlashcardState(null)).toEqual({});
    expect(parseFlashcardState("")).toEqual({});
    expect(parseFlashcardState("{not-json")).toEqual({});
    expect(parseFlashcardState("[]")).toEqual({});

    const validId = FLASHCARDS[0]!.id;
    const raw = JSON.stringify({
      [validId]: { box: 99, dueAt: 1000, reviews: 2, lastRating: "good" },
      "unknown-card": { box: 3, dueAt: 1000, reviews: 1, lastRating: "good" },
      [FLASHCARDS[1]!.id]: { box: "bad", dueAt: 1000, reviews: 1, lastRating: "good" },
      [FLASHCARDS[2]!.id]: { box: 2, dueAt: 1000, reviews: 1, lastRating: "nope" },
    });

    const parsed = parseFlashcardState(raw);
    expect(Object.keys(parsed)).toEqual([validId]);
    expect(parsed[validId]).toEqual({ box: 5, dueAt: 1000, reviews: 2, lastRating: "good" });
  });

  it("is safe during SSR when window is undefined", () => {
    expect(typeof window).toBe("undefined");
    expect(getFlashcardsServerSnapshot()).toEqual({});
    expect(getFlashcardsSnapshot()).toEqual({});
    const unsub = subscribeFlashcards(() => {});
    expect(() => unsub()).not.toThrow();
    expect(() => resetFlashcards()).not.toThrow();
    const rated = rateCard(FLASHCARDS[0]!.id, "good", 5000);
    expect(rated[FLASHCARDS[0]!.id]?.box).toBe(3);
  });

  it("persists to localStorage and notifies subscribers via CustomEvent", () => {
    const { store } = installMockWindow();
    let notifications = 0;
    const unsub = subscribeFlashcards(() => {
      notifications += 1;
    });

    rateCard(FLASHCARDS[0]!.id, "good", 10_000);
    expect(store.has(FLASHCARDS_KEY)).toBe(true);
    expect(notifications).toBe(1);
    expect(countMastered(getFlashcardsSnapshot())).toBe(1);

    // Dispatches custom event and clears cleanly on reset.
    const spy = vi.fn();
    window.addEventListener(FLASHCARDS_EVENT, spy);
    resetFlashcards();
    expect(store.has(FLASHCARDS_KEY)).toBe(false);
    expect(spy).toHaveBeenCalledTimes(1);
    expect(countMastered(getFlashcardsSnapshot())).toBe(0);

    unsub();
  });
});
