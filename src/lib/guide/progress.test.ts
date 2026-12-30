import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  countReadChapters,
  getReadChapters,
  getReadSnapshot,
  GUIDE_PROGRESS_EVENT,
  GUIDE_PROGRESS_KEY,
  markChapterRead,
  nextUnreadChapter,
  parseProgress,
  readAllProgress,
  resetIndustryProgress,
  splitReadSnapshot,
  subscribeGuideProgress,
} from "./progress";

class MemoryStorage implements Storage {
  private store = new Map<string, string>();
  get length() {
    return this.store.size;
  }
  clear() {
    this.store.clear();
  }
  getItem(key: string) {
    return this.store.get(key) ?? null;
  }
  key(index: number) {
    return [...this.store.keys()][index] ?? null;
  }
  removeItem(key: string) {
    this.store.delete(key);
  }
  setItem(key: string, value: string) {
    this.store.set(key, value);
  }
}

class FakeWindow extends EventTarget {
  localStorage: Storage;
  constructor(storage: Storage) {
    super();
    this.localStorage = storage;
  }
}

describe("parseProgress", () => {
  it("returns an empty map for empty, invalid or non-object JSON", () => {
    expect(parseProgress(null)).toEqual({});
    expect(parseProgress(undefined)).toEqual({});
    expect(parseProgress("")).toEqual({});
    expect(parseProgress("{bad json")).toEqual({});
    expect(parseProgress("[]")).toEqual({});
    expect(parseProgress('"consultoria"')).toEqual({});
    expect(parseProgress("42")).toEqual({});
  });

  it("sanitizes entries, deduplicates slugs and ignores unsafe keys", () => {
    const raw = JSON.stringify({
      consultoria: ["como-funciona", "", 123, "como-funciona", "sueldos"],
      "big-law": "not-an-array",
      empty: [],
      constructor: ["evil"],
      prototype: ["evil"],
    });
    expect(parseProgress(raw)).toEqual({
      consultoria: ["como-funciona", "sueldos"],
    });
  });
});

describe("localStorage guide progress", () => {
  let storage: MemoryStorage;
  let win: FakeWindow;

  beforeEach(() => {
    storage = new MemoryStorage();
    win = new FakeWindow(storage);
    vi.stubGlobal("window", win);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("marks chapters read, deduplicates and persists under path:guide-read", () => {
    const events: string[] = [];
    win.addEventListener(GUIDE_PROGRESS_EVENT, (e) => {
      events.push((e as CustomEvent<{ industrySlug: string }>).detail.industrySlug);
    });

    expect(markChapterRead("consultoria", "como-funciona")).toEqual(["como-funciona"]);
    expect(markChapterRead("consultoria", "como-funciona")).toEqual(["como-funciona"]);
    expect(markChapterRead("consultoria", "subsectores")).toEqual(["como-funciona", "subsectores"]);

    expect(getReadChapters("consultoria")).toEqual(["como-funciona", "subsectores"]);
    expect(splitReadSnapshot(getReadSnapshot("consultoria"))).toEqual([
      "como-funciona",
      "subsectores",
    ]);
    expect(JSON.parse(storage.getItem(GUIDE_PROGRESS_KEY) ?? "{}")).toEqual({
      consultoria: ["como-funciona", "subsectores"],
    });
    // Second call for the same chapter is a no-op and emits no duplicate event.
    expect(events).toEqual(["consultoria", "consultoria"]);
  });

  it("keeps industries isolated and cleans up storage when resetting the last industry", () => {
    markChapterRead("consultoria", "como-funciona");
    markChapterRead("big-law", "proceso");

    resetIndustryProgress("consultoria");
    expect(getReadChapters("consultoria")).toEqual([]);
    expect(getReadChapters("big-law")).toEqual(["proceso"]);
    expect(storage.getItem(GUIDE_PROGRESS_KEY)).not.toBeNull();

    resetIndustryProgress("big-law");
    expect(readAllProgress()).toEqual({});
    expect(storage.getItem(GUIDE_PROGRESS_KEY)).toBeNull();
  });

  it("notifies subscribers on custom progress events and matching storage events", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeGuideProgress(listener);

    markChapterRead("consultoria", "como-funciona");
    expect(listener).toHaveBeenCalledTimes(1);

    win.dispatchEvent(new MessageEvent("storage"));
    const unrelated = Object.assign(new Event("storage"), { key: "other-key" });
    win.dispatchEvent(unrelated);
    expect(listener).toHaveBeenCalledTimes(1);

    const matching = Object.assign(new Event("storage"), { key: GUIDE_PROGRESS_KEY });
    win.dispatchEvent(matching);
    expect(listener).toHaveBeenCalledTimes(2);

    const cleared = Object.assign(new Event("storage"), { key: null });
    win.dispatchEvent(cleared);
    expect(listener).toHaveBeenCalledTimes(3);

    unsubscribe();
    markChapterRead("consultoria", "sueldos");
    expect(listener).toHaveBeenCalledTimes(3);
  });

  it("degrades safely when localStorage throws (private browsing / quota)", () => {
    const throwingStorage: Storage = {
      length: 0,
      clear: () => {
        throw new Error("blocked");
      },
      getItem: () => {
        throw new Error("blocked");
      },
      key: () => null,
      removeItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    vi.stubGlobal("window", new FakeWindow(throwingStorage));

    expect(readAllProgress()).toEqual({});
    expect(getReadChapters("consultoria")).toEqual([]);
    expect(() => markChapterRead("consultoria", "como-funciona")).not.toThrow();
    expect(() => resetIndustryProgress("consultoria")).not.toThrow();
  });

  it("is safe on SSR when window is undefined", () => {
    vi.stubGlobal("window", undefined);

    expect(readAllProgress()).toEqual({});
    expect(getReadChapters("consultoria")).toEqual([]);
    expect(getReadSnapshot("consultoria")).toBe("");
    expect(markChapterRead("consultoria", "como-funciona")).toEqual(["como-funciona"]);
    expect(() => resetIndustryProgress("consultoria")).not.toThrow();
    const unsubscribe = subscribeGuideProgress(() => {});
    expect(() => unsubscribe()).not.toThrow();
  });

  it("caches parsed progress and snapshots until storage changes or a cross-tab storage event arrives", () => {
    storage.setItem(
      GUIDE_PROGRESS_KEY,
      JSON.stringify({ consultoria: ["como-funciona", "subsectores"] }),
    );
    const parseSpy = vi.spyOn(JSON, "parse");
    try {
      for (let i = 0; i < 21; i++) {
        expect(splitReadSnapshot(getReadSnapshot("consultoria"))).toEqual([
          "como-funciona",
          "subsectores",
        ]);
      }
      expect(getReadSnapshot("big-law")).toBe("");
      expect(parseSpy).toHaveBeenCalledTimes(1);

      // Same-tab mutation populates the cache directly without re-parsing.
      markChapterRead("consultoria", "sueldos");
      for (let i = 0; i < 21; i++) {
        expect(splitReadSnapshot(getReadSnapshot("consultoria"))).toEqual([
          "como-funciona",
          "subsectores",
          "sueldos",
        ]);
      }
      expect(parseSpy).toHaveBeenCalledTimes(1);

      // Cross-tab storage update invalidates the cache on next read and parses once.
      const listener = vi.fn(() => {
        expect(splitReadSnapshot(getReadSnapshot("consultoria"))).toEqual([
          "como-funciona",
          "proceso",
        ]);
      });
      const unsub = subscribeGuideProgress(listener);
      storage.setItem(
        GUIDE_PROGRESS_KEY,
        JSON.stringify({ consultoria: ["como-funciona", "proceso"] }),
      );
      win.dispatchEvent(Object.assign(new Event("storage"), { key: GUIDE_PROGRESS_KEY }));
      expect(listener).toHaveBeenCalledTimes(1);
      expect(splitReadSnapshot(getReadSnapshot("consultoria"))).toEqual([
        "como-funciona",
        "proceso",
      ]);
      expect(parseSpy).toHaveBeenCalledTimes(2);
      unsub();
    } finally {
      parseSpy.mockRestore();
    }
  });

  it("returns shallow copies from readAllProgress and does not corrupt cache when setItem throws", () => {
    markChapterRead("consultoria", "como-funciona");

    const copy = readAllProgress();
    copy.consultoria = ["mutated"];
    copy.extra = ["injected"];
    expect(readAllProgress()).toEqual({ consultoria: ["como-funciona"] });

    // Simulate quota error during setItem; cached state must remain intact.
    const quotaStorage: Storage = {
      get length() {
        return storage.length;
      },
      clear: () => storage.clear(),
      getItem: (key) => storage.getItem(key),
      key: (index) => storage.key(index),
      removeItem: () => {
        throw new Error("quota");
      },
      setItem: () => {
        throw new Error("quota");
      },
    };
    vi.stubGlobal("window", new FakeWindow(quotaStorage));

    markChapterRead("consultoria", "sueldos");
    expect(readAllProgress()).toEqual({ consultoria: ["como-funciona"] });
    expect(splitReadSnapshot(getReadSnapshot("consultoria"))).toEqual(["como-funciona"]);
  });
});

describe("countReadChapters and nextUnreadChapter", () => {
  const chapters = [
    { slug: "como-funciona", title: "Cómo funciona" },
    { slug: "subsectores", title: "Subsectores" },
    { slug: "el-trabajo", title: "El trabajo" },
  ];

  it("counts only known chapters and ignores stale slugs", () => {
    expect(countReadChapters(chapters, [])).toBe(0);
    expect(countReadChapters(chapters, ["como-funciona", "estrategia-vieja"])).toBe(1);
    expect(countReadChapters(chapters, ["como-funciona", "subsectores", "el-trabajo"])).toBe(3);
  });

  it("returns the first unread chapter in order or undefined when all are read", () => {
    expect(nextUnreadChapter(chapters, [])?.slug).toBe("como-funciona");
    expect(nextUnreadChapter(chapters, ["como-funciona"])?.slug).toBe("subsectores");
    expect(nextUnreadChapter(chapters, ["como-funciona", "el-trabajo"])?.slug).toBe("subsectores");
    expect(
      nextUnreadChapter(chapters, ["como-funciona", "subsectores", "el-trabajo"]),
    ).toBeUndefined();
  });
});
