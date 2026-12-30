import { afterEach, describe, expect, it, vi } from "vitest";
import { STUDY_STORAGE_KEY_LIST } from "./aggregate";
import {
  EMPTY_ENTRY_PROGRESS,
  ENTRY_STUDY_KEY_LIST,
  ENTRY_STUDY_KEYS,
  getEntryProgressSnapshot,
  getIndustryEntryProgress,
  getStoredStudyFingerprint,
  hasAnyStoredStudyKey,
  resetEntryProgressCache,
  type EntryStorageSource,
} from "./entry-progress";

function createMemoryStorage(initial: Record<string, string> = {}): EntryStorageSource & {
  map: Map<string, string>;
} {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    map,
    getItem: (key) => map.get(key) ?? null,
  };
}

afterEach(() => {
  resetEntryProgressCache();
  vi.restoreAllMocks();
});

describe("entry-progress key list parity", () => {
  it("lists all 11 study storage keys matching aggregate.ts", () => {
    expect(ENTRY_STUDY_KEY_LIST).toHaveLength(11);
    expect([...ENTRY_STUDY_KEY_LIST].sort()).toEqual([...STUDY_STORAGE_KEY_LIST].sort());
  });
});

describe("hasAnyStoredStudyKey", () => {
  it("returns false for empty storage, null/empty values, or inaccessible storage", () => {
    expect(hasAnyStoredStudyKey({})).toBe(false);
    expect(hasAnyStoredStudyKey(createMemoryStorage())).toBe(false);
    expect(
      hasAnyStoredStudyKey({
        [ENTRY_STUDY_KEYS.guideRead]: "",
        [ENTRY_STUDY_KEYS.exerciseDone]: null,
      }),
    ).toBe(false);

    const throwingStorage: EntryStorageSource = {
      getItem: () => {
        throw new Error("SecurityError: storage blocked");
      },
    };
    expect(hasAnyStoredStudyKey(throwingStorage)).toBe(false);
    expect(getStoredStudyFingerprint(throwingStorage)).toBe("");
  });

  it("returns true when any of the 11 study keys is present", () => {
    for (const key of ENTRY_STUDY_KEY_LIST) {
      expect(hasAnyStoredStudyKey({ [key]: "{}" })).toBe(true);
      expect(getStoredStudyFingerprint({ [key]: "{}" })).not.toBe("");
    }
  });
});

describe("getEntryProgressSnapshot caching and parsing", () => {
  it("performs zero JSON.parse calls when storage is empty", () => {
    const parseSpy = vi.spyOn(JSON, "parse");
    const store = createMemoryStorage();

    for (let i = 0; i < 7; i += 1) {
      expect(getEntryProgressSnapshot(store)).toBe(EMPTY_ENTRY_PROGRESS);
    }

    expect(parseSpy).not.toHaveBeenCalled();
  });

  it("reuses the cached snapshot and parses each key only once across repeated reads", () => {
    const parseSpy = vi.spyOn(JSON, "parse");
    const store = createMemoryStorage({
      [ENTRY_STUDY_KEYS.guideRead]: JSON.stringify({
        consultoria: ["como-funciona", "subsectores", "como-funciona", "invalid-chapter"],
        "private-equity": ["como-funciona"],
      }),
      [ENTRY_STUDY_KEYS.exerciseDone]: JSON.stringify(["consultoria", "consultoria", "unknown"]),
    });

    const first = getEntryProgressSnapshot(store);
    for (let i = 0; i < 6; i += 1) {
      expect(getEntryProgressSnapshot(store)).toBe(first);
    }

    expect(parseSpy).toHaveBeenCalledTimes(2);
    expect(getIndustryEntryProgress(first, "consultoria")).toEqual({
      readCount: 2,
      simulatorDone: true,
    });
    expect(getIndustryEntryProgress(first, "private-equity")).toEqual({
      readCount: 1,
      simulatorDone: false,
    });
    expect(getIndustryEntryProgress(first, "big-law")).toEqual({
      readCount: 0,
      simulatorDone: false,
    });
  });

  it("invalidates only the changed key when localStorage updates", () => {
    const parseSpy = vi.spyOn(JSON, "parse");
    const store = createMemoryStorage({
      [ENTRY_STUDY_KEYS.guideRead]: JSON.stringify({ consultoria: ["como-funciona"] }),
      [ENTRY_STUDY_KEYS.exerciseDone]: JSON.stringify(["consultoria"]),
    });

    const snap1 = getEntryProgressSnapshot(store);
    expect(parseSpy).toHaveBeenCalledTimes(2);

    // Update only guideRead; exerciseDone remains cached.
    store.map.set(
      ENTRY_STUDY_KEYS.guideRead,
      JSON.stringify({ consultoria: ["como-funciona", "el-trabajo"] }),
    );
    const snap2 = getEntryProgressSnapshot(store);
    expect(snap2).not.toBe(snap1);
    expect(parseSpy).toHaveBeenCalledTimes(3);
    expect(getIndustryEntryProgress(snap2, "consultoria")).toEqual({
      readCount: 2,
      simulatorDone: true,
    });
    expect(getEntryProgressSnapshot(store)).toBe(snap2);
    expect(parseSpy).toHaveBeenCalledTimes(3);
  });

  it("handles corrupted JSON, non-matching shapes, and prototype-polluting keys without throwing", () => {
    const corrupted = getEntryProgressSnapshot({
      [ENTRY_STUDY_KEYS.guideRead]: "{not valid json",
      [ENTRY_STUDY_KEYS.exerciseDone]: "[broken",
    });
    expect(corrupted).toBe(EMPTY_ENTRY_PROGRESS);

    resetEntryProgressCache();
    const unsafe = getEntryProgressSnapshot({
      [ENTRY_STUDY_KEYS.guideRead]:
        '{"__proto__":["como-funciona"],"constructor":["como-funciona"],"prototype":["como-funciona"],"unknown-slug":["como-funciona"]}',
      [ENTRY_STUDY_KEYS.exerciseDone]: JSON.stringify([
        "__proto__",
        "constructor",
        "prototype",
        "not-an-industry",
        123,
      ]),
    });
    expect(unsafe).toBe(EMPTY_ENTRY_PROGRESS);
    expect(getIndustryEntryProgress(unsafe, "__proto__")).toEqual({
      readCount: 0,
      simulatorDone: false,
    });
    expect(getIndustryEntryProgress(unsafe, "constructor")).toEqual({
      readCount: 0,
      simulatorDone: false,
    });
    expect(getIndustryEntryProgress(unsafe, "toString")).toEqual({
      readCount: 0,
      simulatorDone: false,
    });
  });

  it("degrades silently when storage throws on getItem", () => {
    const throwingStorage: EntryStorageSource = {
      getItem: () => {
        throw new Error("QuotaExceededError");
      },
    };
    expect(getEntryProgressSnapshot(throwingStorage)).toBe(EMPTY_ENTRY_PROGRESS);
  });
});
