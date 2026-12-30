/**
 * Zero-dependency browser-local entry progress store for public landing pages.
 *
 * Keeps `/industrias`, `/preparacion`, and `/empezar` free from `aggregate.ts`, `planner.ts`,
 * and `content/catalog.ts` on initial load. Caches parsed `path:guide-read` and
 * `path:exercise-done.v1` summaries keyed by raw string values so all industry badges share one
 * parse pass and `useSyncExternalStore` receives referentially stable snapshots.
 */

export const ENTRY_STUDY_KEYS = {
  guideRead: "path:guide-read",
  exerciseDone: "path:exercise-done.v1",
  flashcards: "path:flashcards.v1",
  mathDrill: "path:math-drill.v1",
  exhibitDrill: "path.exhibit-drill.v1",
  studyNotes: "path:study-notes.v1",
  quickCheck: "path:quick-check.v1",
  studyPlan: "path:study-plan.v1",
  studyActivity: "path:study-activity.v1",
  questionPractice: "path:question-practice.v1",
  practiceHistory: "path.practice.history.v1",
} as const;

export const ENTRY_STUDY_KEY_LIST: readonly string[] = Object.values(ENTRY_STUDY_KEYS);

type StorageLike = Pick<Storage, "getItem">;
export type EntryStorageSource = StorageLike | Record<string, string | null | undefined>;

export type EntryProgressSnapshot = {
  readonly readCounts: Readonly<Record<string, number>>;
  readonly simulatorDone: Readonly<Record<string, true>>;
};

export const EMPTY_ENTRY_PROGRESS: EntryProgressSnapshot = Object.freeze({
  readCounts: Object.freeze({}),
  simulatorDone: Object.freeze({}),
});

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

const VALID_INDUSTRY_SLUGS = new Set([
  "consultoria",
  "inteligencia-artificial",
  "data-science",
  "private-equity",
  "banca-de-inversion",
  "big-law",
  "emprendimiento",
]);

const VALID_SECTION_SLUGS = new Set([
  "como-funciona",
  "subsectores",
  "el-trabajo",
  "perfiles",
  "empresas",
  "sueldos",
  "proceso",
  "ejercicio",
  "recursos",
  "personas",
]);

function isSafeKey(key: string): boolean {
  return key.length > 0 && !UNSAFE_KEYS.has(key);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isStorageLike(source: EntryStorageSource): source is StorageLike {
  return typeof (source as StorageLike).getItem === "function";
}

function readRaw(source: EntryStorageSource | null, key: string): string | null {
  if (!source) return null;
  try {
    if (isStorageLike(source)) {
      return source.getItem(key);
    }
    if (!Object.prototype.hasOwnProperty.call(source, key)) return null;
    const value = source[key];
    return typeof value === "string" ? value : null;
  } catch {
    return null;
  }
}

function safeJsonParse(raw: string | null): unknown {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function parseGuideReadCounts(raw: string | null): Record<string, number> {
  const parsed = safeJsonParse(raw);
  if (!isPlainObject(parsed)) return {};
  const counts: Record<string, number> = {};
  for (const [industry, value] of Object.entries(parsed)) {
    if (!isSafeKey(industry) || !VALID_INDUSTRY_SLUGS.has(industry) || !Array.isArray(value)) {
      continue;
    }
    const seen = new Set<string>();
    for (const item of value) {
      if (typeof item === "string" && VALID_SECTION_SLUGS.has(item)) {
        seen.add(item);
      }
    }
    if (seen.size > 0) {
      counts[industry] = seen.size;
    }
  }
  return counts;
}

function parseExerciseDoneMap(raw: string | null): Record<string, true> {
  const parsed = safeJsonParse(raw);
  if (!Array.isArray(parsed)) return {};
  const done: Record<string, true> = {};
  for (const item of parsed) {
    if (typeof item === "string" && isSafeKey(item) && VALID_INDUSTRY_SLUGS.has(item)) {
      done[item] = true;
    }
  }
  return done;
}

let cachedRawGuideRead: string | null = null;
let cachedReadCounts: Readonly<Record<string, number>> = EMPTY_ENTRY_PROGRESS.readCounts;
let cachedRawExerciseDone: string | null = null;
let cachedSimulatorDone: Readonly<Record<string, true>> = EMPTY_ENTRY_PROGRESS.simulatorDone;
let cachedSnapshot: EntryProgressSnapshot = EMPTY_ENTRY_PROGRESS;

/** Clears the in-memory parsed cache (useful in unit tests). */
export function resetEntryProgressCache(): void {
  cachedRawGuideRead = null;
  cachedReadCounts = EMPTY_ENTRY_PROGRESS.readCounts;
  cachedRawExerciseDone = null;
  cachedSimulatorDone = EMPTY_ENTRY_PROGRESS.simulatorDone;
  cachedSnapshot = EMPTY_ENTRY_PROGRESS;
}

/**
 * Returns `true` when at least one of the 11 Path study keys is present in storage.
 * Safe during SSR and private browsing (returns `false` without throwing or parsing JSON).
 */
export function hasAnyStoredStudyKey(source?: EntryStorageSource): boolean {
  const store: EntryStorageSource | null = source ?? getBrowserStorage();
  if (!store) return false;
  for (const key of ENTRY_STUDY_KEY_LIST) {
    const raw = readRaw(store, key);
    if (raw !== null && raw.length > 0) {
      return true;
    }
  }
  return false;
}

/**
 * Returns a primitive fingerprint across all 11 study keys when at least one key is stored,
 * or `""` when storage is empty or unavailable.
 */
export function getStoredStudyFingerprint(source?: EntryStorageSource): string {
  const store: EntryStorageSource | null = source ?? getBrowserStorage();
  if (!store) return "";
  let anyPresent = false;
  const parts: string[] = [];
  for (const key of ENTRY_STUDY_KEY_LIST) {
    const raw = readRaw(store, key);
    if (raw !== null && raw.length > 0) {
      anyPresent = true;
      parts.push(raw);
    } else {
      parts.push("");
    }
  }
  return anyPresent ? `1|${parts.join("\u001e")}` : "";
}

/**
 * Reads and caches parsed chapter read counts (`path:guide-read`) and simulator completions
 * (`path:exercise-done.v1`) keyed by their raw string values.
 *
 * Returns a referentially stable `EntryProgressSnapshot` suitable for `useSyncExternalStore`.
 */
export function getEntryProgressSnapshot(source?: EntryStorageSource): EntryProgressSnapshot {
  const store: EntryStorageSource | null = source ?? getBrowserStorage();
  if (!store) return EMPTY_ENTRY_PROGRESS;

  const rawGuideRead = readRaw(store, ENTRY_STUDY_KEYS.guideRead);
  const rawExerciseDone = readRaw(store, ENTRY_STUDY_KEYS.exerciseDone);

  if (rawGuideRead === null && rawExerciseDone === null) {
    return EMPTY_ENTRY_PROGRESS;
  }

  const guideChanged = rawGuideRead !== cachedRawGuideRead;
  const exerciseChanged = rawExerciseDone !== cachedRawExerciseDone;

  if (!guideChanged && !exerciseChanged) {
    return cachedSnapshot;
  }

  if (guideChanged) {
    cachedRawGuideRead = rawGuideRead;
    const parsedCounts = parseGuideReadCounts(rawGuideRead);
    cachedReadCounts =
      Object.keys(parsedCounts).length > 0 ? parsedCounts : EMPTY_ENTRY_PROGRESS.readCounts;
  }

  if (exerciseChanged) {
    cachedRawExerciseDone = rawExerciseDone;
    const parsedDone = parseExerciseDoneMap(rawExerciseDone);
    cachedSimulatorDone =
      Object.keys(parsedDone).length > 0 ? parsedDone : EMPTY_ENTRY_PROGRESS.simulatorDone;
  }

  const isEmpty =
    cachedReadCounts === EMPTY_ENTRY_PROGRESS.readCounts &&
    cachedSimulatorDone === EMPTY_ENTRY_PROGRESS.simulatorDone;

  cachedSnapshot = isEmpty
    ? EMPTY_ENTRY_PROGRESS
    : {
        readCounts: cachedReadCounts,
        simulatorDone: cachedSimulatorDone,
      };

  return cachedSnapshot;
}

/** Reads `{ readCount, simulatorDone }` for one industry slug from a cached snapshot. */
export function getIndustryEntryProgress(
  snapshot: EntryProgressSnapshot,
  slug: string,
): { readCount: number; simulatorDone: boolean } {
  if (!isSafeKey(slug) || !VALID_INDUSTRY_SLUGS.has(slug)) {
    return { readCount: 0, simulatorDone: false };
  }
  return {
    readCount: Object.prototype.hasOwnProperty.call(snapshot.readCounts, slug)
      ? (snapshot.readCounts[slug] ?? 0)
      : 0,
    simulatorDone: Object.prototype.hasOwnProperty.call(snapshot.simulatorDone, slug),
  };
}
