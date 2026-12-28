import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearQuickCheckStatus,
  clearStudyNote,
  DEFAULT_STUDY_PREFS,
  exportStudyNotesMarkdown,
  getBookmarkedKeysSnapshot,
  getQuickCheckSnapshot,
  getQuickCheckStatus,
  getServerQuickCheckSnapshot,
  getServerStudyNoteSnapshot,
  getServerStudyPrefsSnapshot,
  getStudyNote,
  getStudyNoteSnapshot,
  getStudyPrefsSnapshot,
  isNoteBookmarked,
  parseQuickChecks,
  parseStudyNotes,
  parseStudyNoteSnapshot,
  parseStudyPrefs,
  parseStudyPrefsSnapshot,
  QUICK_CHECK_KEY,
  readAllQuickChecks,
  readAllStudyNotes,
  readStudyPrefs,
  saveStudyNote,
  setQuickCheckStatus,
  setStudyFocusMode,
  setStudyFontSize,
  splitSnapshotKeys,
  STUDY_NOTES_KEY,
  STUDY_PREFS_KEY,
  subscribeQuickChecks,
  subscribeStudyNotes,
  subscribeStudyPrefs,
  toggleBookmark,
  toggleQuickCheckStatus,
  toggleStudyFocusMode,
  toggleStudyFontSize,
  writeStudyPrefs,
} from "./study-store";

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

describe("parsers and corrupted JSON sanitization", () => {
  it("sanitizes study prefs from empty, invalid or unexpected values", () => {
    expect(parseStudyPrefs(null)).toEqual(DEFAULT_STUDY_PREFS);
    expect(parseStudyPrefs(undefined)).toEqual(DEFAULT_STUDY_PREFS);
    expect(parseStudyPrefs("{broken")).toEqual(DEFAULT_STUDY_PREFS);
    expect(parseStudyPrefs("[]")).toEqual(DEFAULT_STUDY_PREFS);
    expect(parseStudyPrefs('{"fontSize":"huge","focusMode":"yes"}')).toEqual({
      fontSize: "normal",
      focusMode: false,
    });
    expect(parseStudyPrefs('{"fontSize":"large","focusMode":true}')).toEqual({
      fontSize: "large",
      focusMode: true,
    });
  });

  it("sanitizes study notes, drops empty unbookmarked entries and blocks prototype pollution", () => {
    expect(parseStudyNotes(null)).toEqual({});
    expect(parseStudyNotes("{bad")).toEqual({});
    expect(parseStudyNotes("[]")).toEqual({});

    const raw = JSON.stringify({
      "consultoria/como-funciona": {
        bookmarked: true,
        note: "Repasar datos AEC",
        title: "Consultoría: Cómo funciona",
        href: "/industrias/consultoria/como-funciona",
        updatedAt: "2026-12-28T10:00:00.000Z",
      },
      "big-law/sueldos": {
        bookmarked: false,
        note: "   ",
        title: "Big Law: Sueldos",
        href: "/industrias/big-law/sueldos",
        updatedAt: "2026-12-28T10:00:00.000Z",
      },
      invalid: "not-an-object",
      constructor: { bookmarked: true, note: "evil" },
      prototype: { bookmarked: true, note: "evil" },
    });

    expect(parseStudyNotes(raw)).toEqual({
      "consultoria/como-funciona": {
        bookmarked: true,
        note: "Repasar datos AEC",
        title: "Consultoría: Cómo funciona",
        href: "/industrias/consultoria/como-funciona",
        updatedAt: "2026-12-28T10:00:00.000Z",
      },
    });
  });

  it("sanitizes quick-check statuses and rejects unknown values or unsafe keys", () => {
    expect(parseQuickChecks(null)).toEqual({});
    expect(parseQuickChecks("{bad")).toEqual({});
    expect(parseQuickChecks('"mastered"')).toEqual({});

    const raw = JSON.stringify({
      "qc-1": "mastered",
      "qc-2": "review",
      "qc-3": "unknown",
      "qc-4": 123,
      constructor: "mastered",
      prototype: "review",
    });

    expect(parseQuickChecks(raw)).toEqual({
      "qc-1": "mastered",
      "qc-2": "review",
    });
  });
});

describe("study-store localStorage operations", () => {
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

  it("toggles reading font size and focus mode, syncing snapshots and storage cleanup", () => {
    const listener = vi.fn();
    const unsub = subscribeStudyPrefs(listener);

    expect(readStudyPrefs()).toEqual({ fontSize: "normal", focusMode: false });
    expect(getStudyPrefsSnapshot()).toBe("normal|0");
    expect(parseStudyPrefsSnapshot(getStudyPrefsSnapshot())).toEqual({
      fontSize: "normal",
      focusMode: false,
    });

    toggleStudyFontSize();
    expect(readStudyPrefs()).toEqual({ fontSize: "large", focusMode: false });
    expect(getStudyPrefsSnapshot()).toBe("large|0");
    expect(storage.getItem(STUDY_PREFS_KEY)).not.toBeNull();

    toggleStudyFocusMode();
    expect(readStudyPrefs()).toEqual({ fontSize: "large", focusMode: true });
    expect(getStudyPrefsSnapshot()).toBe("large|1");

    setStudyFontSize("normal");
    setStudyFocusMode(false);
    expect(readStudyPrefs()).toEqual({ fontSize: "normal", focusMode: false });
    // Default state cleans up the key from storage.
    expect(storage.getItem(STUDY_PREFS_KEY)).toBeNull();
    expect(listener).toHaveBeenCalledTimes(4);

    // Cross-tab storage events only fire for matching key or clear (null).
    win.dispatchEvent(Object.assign(new Event("storage"), { key: "other-key" }));
    expect(listener).toHaveBeenCalledTimes(4);
    win.dispatchEvent(Object.assign(new Event("storage"), { key: STUDY_PREFS_KEY }));
    expect(listener).toHaveBeenCalledTimes(5);

    unsub();
    writeStudyPrefs({ fontSize: "large", focusMode: false });
    expect(listener).toHaveBeenCalledTimes(5);
  });

  it("supports bookmark and personal note CRUD with clean storage lifecycle", () => {
    const listener = vi.fn();
    const unsub = subscribeStudyNotes(listener);
    const meta = {
      title: "Consultoría: Cómo funciona",
      href: "/industrias/consultoria/como-funciona",
    };

    expect(getStudyNote("consultoria/como-funciona")).toBeNull();
    expect(isNoteBookmarked("consultoria/como-funciona")).toBe(false);
    expect(getStudyNoteSnapshot("consultoria/como-funciona")).toBe("");

    // Bookmarking creates the entry.
    const bookmarked = toggleBookmark("consultoria/como-funciona", meta);
    expect(bookmarked?.bookmarked).toBe(true);
    expect(bookmarked?.note).toBe("");
    expect(isNoteBookmarked("consultoria/como-funciona")).toBe(true);
    expect(splitSnapshotKeys(getBookmarkedKeysSnapshot("consultoria/"))).toEqual(["como-funciona"]);

    // Saving a note preserves the bookmark.
    const withNote = saveStudyNote("consultoria/como-funciona", "72 % primer empleo AEC", meta);
    expect(withNote?.bookmarked).toBe(true);
    expect(withNote?.note).toBe("72 % primer empleo AEC");

    const parsedSnap = parseStudyNoteSnapshot(getStudyNoteSnapshot("consultoria/como-funciona"));
    expect(parsedSnap?.note).toBe("72 % primer empleo AEC");
    expect(parsedSnap?.bookmarked).toBe(true);

    // Unbookmarking while a note exists keeps the note.
    const unbookmarked = toggleBookmark("consultoria/como-funciona", meta);
    expect(unbookmarked?.bookmarked).toBe(false);
    expect(unbookmarked?.note).toBe("72 % primer empleo AEC");
    expect(splitSnapshotKeys(getBookmarkedKeysSnapshot("consultoria/"))).toEqual([]);

    // Clearing the note when not bookmarked deletes the entry and cleans storage.
    expect(clearStudyNote("consultoria/como-funciona")).toBeNull();
    expect(readAllStudyNotes()).toEqual({});
    expect(storage.getItem(STUDY_NOTES_KEY)).toBeNull();

    // Clearing a note when bookmarked keeps the bookmark intact.
    toggleBookmark("prep/assessment-centres", {
      title: "Assessment centres",
      href: "/preparacion/guias/assessment-centres",
    });
    saveStudyNote("prep/assessment-centres", "Regla 20/60/20", {
      title: "Assessment centres",
      href: "/preparacion/guias/assessment-centres",
    });
    const keptBookmark = clearStudyNote("prep/assessment-centres");
    expect(keptBookmark?.bookmarked).toBe(true);
    expect(keptBookmark?.note).toBe("");

    win.dispatchEvent(Object.assign(new Event("storage"), { key: STUDY_NOTES_KEY }));
    expect(listener).toHaveBeenCalled();

    unsub();
  });

  it("toggles, sets and clears quick-check statuses cleanly", () => {
    const listener = vi.fn();
    const unsub = subscribeQuickChecks(listener);

    expect(getQuickCheckStatus("consultoria-como-funciona")).toBeNull();
    expect(getQuickCheckSnapshot("consultoria-como-funciona")).toBe("");

    expect(toggleQuickCheckStatus("consultoria-como-funciona", "mastered")).toBe("mastered");
    expect(getQuickCheckSnapshot("consultoria-como-funciona")).toBe("mastered");
    expect(readAllQuickChecks()).toEqual({ "consultoria-como-funciona": "mastered" });

    // Switching to review updates value.
    setQuickCheckStatus("consultoria-como-funciona", "review");
    expect(getQuickCheckStatus("consultoria-como-funciona")).toBe("review");

    // Clicking active status toggles it off and cleans up storage.
    expect(toggleQuickCheckStatus("consultoria-como-funciona", "review")).toBeNull();
    expect(readAllQuickChecks()).toEqual({});
    expect(storage.getItem(QUICK_CHECK_KEY)).toBeNull();

    setQuickCheckStatus("big-law-proceso", "mastered");
    clearQuickCheckStatus("big-law-proceso");
    expect(readAllQuickChecks()).toEqual({});

    win.dispatchEvent(Object.assign(new Event("storage"), { key: QUICK_CHECK_KEY }));
    expect(listener).toHaveBeenCalled();
    unsub();
  });

  it("degrades silently when localStorage throws (private browsing / quota)", () => {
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

    expect(readStudyPrefs()).toEqual(DEFAULT_STUDY_PREFS);
    expect(() => toggleStudyFontSize()).not.toThrow();
    expect(readAllStudyNotes()).toEqual({});
    expect(() =>
      toggleBookmark("consultoria/sueldos", {
        title: "Consultoría: Sueldos",
        href: "/industrias/consultoria/sueldos",
      }),
    ).not.toThrow();
    expect(readAllQuickChecks()).toEqual({});
    expect(() => toggleQuickCheckStatus("qc-1", "mastered")).not.toThrow();
  });

  it("is completely safe on SSR when window is undefined", () => {
    vi.stubGlobal("window", undefined);

    expect(getServerStudyPrefsSnapshot()).toBe("normal|0");
    expect(getServerStudyNoteSnapshot()).toBe("");
    expect(getServerQuickCheckSnapshot()).toBe("");
    expect(readStudyPrefs()).toEqual(DEFAULT_STUDY_PREFS);
    expect(getStudyPrefsSnapshot()).toBe("normal|0");
    expect(readAllStudyNotes()).toEqual({});
    expect(getStudyNoteSnapshot("consultoria/como-funciona")).toBe("");
    expect(getBookmarkedKeysSnapshot("consultoria/")).toBe("");
    expect(readAllQuickChecks()).toEqual({});
    expect(getQuickCheckSnapshot("qc-1")).toBe("");

    const u1 = subscribeStudyPrefs(() => {});
    const u2 = subscribeStudyNotes(() => {});
    const u3 = subscribeQuickChecks(() => {});
    expect(() => {
      u1();
      u2();
      u3();
    }).not.toThrow();
  });
});

describe("exportStudyNotesMarkdown", () => {
  it("returns a clean empty Spanish Markdown document when there are no notes or bookmarks", () => {
    const md = exportStudyNotesMarkdown({});
    expect(md).toContain("# Notas y capítulos guardados en Path");
    expect(md).toContain("Todavía no tienes capítulos guardados");
  });

  it("exports bookmarks and personal notes in clean Spanish Markdown sorted by recency", () => {
    const md = exportStudyNotesMarkdown({
      "big-law/proceso": {
        bookmarked: true,
        note: "70 % examen estatal + 30 % máster.",
        title: "Big Law: Proceso de selección",
        href: "/industrias/big-law/proceso",
        updatedAt: "2026-12-28T11:30:00.000Z",
      },
      "prep/entrevistas-de-caso": {
        bookmarked: false,
        note: "Practicar estructura MECE en voz alta.",
        title: "Entrevistas de caso",
        href: "/preparacion/guias/entrevistas-de-caso",
        updatedAt: "2026-12-28T12:00:00.000Z",
      },
      "consultoria/sueldos": {
        bookmarked: true,
        note: "",
        title: "Consultoría: Sueldos",
        href: "/industrias/consultoria/sueldos",
        updatedAt: "2026-12-27T09:00:00.000Z",
      },
    });

    expect(md).toContain("# Notas y capítulos guardados en Path");
    expect(md).toContain("## Entrevistas de caso");
    expect(md).toContain("- Estado: Con nota");
    expect(md).toContain("Practicar estructura MECE en voz alta.");
    expect(md).toContain("## Big Law: Proceso de selección");
    expect(md).toContain("- Estado: Guardado, Con nota");
    expect(md).toContain("- Ruta: /industrias/big-law/proceso");
    expect(md).toContain("- Actualizado: 2026-12-28");
    expect(md).toContain("70 % examen estatal + 30 % máster.");
    expect(md).toContain("## Consultoría: Sueldos");
    expect(md).toContain("- Estado: Guardado");

    // More recent entry appears first.
    expect(md.indexOf("## Entrevistas de caso")).toBeLessThan(
      md.indexOf("## Big Law: Proceso de selección"),
    );
    expect(md.indexOf("## Big Law: Proceso de selección")).toBeLessThan(
      md.indexOf("## Consultoría: Sueldos"),
    );
  });
});
