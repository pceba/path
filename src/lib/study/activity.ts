/**
 * Zero-dependency daily study activity logger, streak calculator, and cross-tool storage sync.
 * Kept separate from `planner.ts` so tiny client islands never pull `content/catalog.ts`.
 */

export const STUDY_ACTIVITY_KEY = "path:study-activity.v1";
export const STUDY_SYNC_EVENT = "path:study-change";

export const STUDY_WATCHED_EVENTS = [
  STUDY_SYNC_EVENT,
  "path:guide-read-change",
  "path:exercise-done-change",
  "path:flashcards-change",
  "path:study-notes-change",
  "path:quick-check-change",
  "path:question-practice-change",
] as const;

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MS_PER_DAY = 86_400_000;
const MAX_ACTIVITY_DAYS = 365;

/** Validates a calendar date in strict `YYYY-MM-DD` format (rejects e.g. `2026-02-30`). */
export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

export function isoToUtcMs(iso: string): number | null {
  if (!isValidIsoDate(iso)) return null;
  const [yearStr, monthStr, dayStr] = iso.split("-");
  return Date.UTC(Number(yearStr), Number(monthStr) - 1, Number(dayStr));
}

export function utcMsToIso(ms: number): string {
  const date = new Date(ms);
  const year = String(date.getUTCFullYear()).padStart(4, "0");
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Formats a Date object as local calendar `YYYY-MM-DD`. */
export function toLocalIsoDate(date: Date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function dispatchStudyChange(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(STUDY_SYNC_EVENT));
  } catch {
    // Ignore environments without CustomEvent support.
  }
}

/** Parses raw JSON into a sorted, deduplicated list of valid `YYYY-MM-DD` activity dates. */
export function parseStudyActivity(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const unique = new Set<string>();
    for (const item of parsed) {
      if (isValidIsoDate(item)) unique.add(item);
    }
    return [...unique].sort();
  } catch {
    return [];
  }
}

/**
 * Records a study activity day (`todayIso` or local today) into `path:study-activity.v1`.
 * Keeps dates sorted, unique, and capped at the most recent 365 days.
 */
export function recordStudyActivity(todayIso?: string, storage?: StorageLike): string[] {
  const day = todayIso && isValidIsoDate(todayIso) ? todayIso : toLocalIsoDate();
  const store = storage ?? getBrowserStorage();
  if (!store) return [day];

  let existing: string[] = [];
  try {
    existing = parseStudyActivity(store.getItem(STUDY_ACTIVITY_KEY));
  } catch {
    existing = [];
  }

  if (existing.includes(day)) return existing;
  const updated = [...existing, day].sort().slice(-MAX_ACTIVITY_DAYS);
  try {
    store.setItem(STUDY_ACTIVITY_KEY, JSON.stringify(updated));
  } catch {
    // Private browsing or quota exceeded: degrade silently.
  }
  if (!storage) dispatchStudyChange();
  return updated;
}

/**
 * Computes the active daily study streak ending on `todayIso` (or `todayIso - 1` if today
 * has not been logged yet so an active streak does not vanish at midnight).
 */
export function computeStudyStreak(dates: readonly string[], todayIso?: string): number {
  const baseIso = todayIso ?? toLocalIsoDate();
  const baseMs = isoToUtcMs(baseIso);
  if (baseMs === null) return 0;

  const valid = new Set<string>();
  for (const item of dates) {
    if (isValidIsoDate(item) && item <= baseIso) {
      valid.add(item);
    }
  }
  if (valid.size === 0) return 0;

  let cursorMs = baseMs;
  if (!valid.has(baseIso)) {
    const yesterdayMs = baseMs - MS_PER_DAY;
    if (!valid.has(utcMsToIso(yesterdayMs))) return 0;
    cursorMs = yesterdayMs;
  }

  let streak = 0;
  while (valid.has(utcMsToIso(cursorMs))) {
    streak += 1;
    cursorMs -= MS_PER_DAY;
  }
  return streak;
}

/** Counts distinct active study days in the inclusive 7-day window ending on `todayIso`. */
export function activeDaysLast7(dates: readonly string[], todayIso?: string): number {
  const baseIso = todayIso ?? toLocalIsoDate();
  const baseMs = isoToUtcMs(baseIso);
  if (baseMs === null) return 0;

  const startMs = baseMs - 6 * MS_PER_DAY;
  const seen = new Set<string>();
  for (const item of dates) {
    const ms = isoToUtcMs(item);
    if (ms !== null && ms >= startMs && ms <= baseMs) {
      seen.add(item);
    }
  }
  return seen.size;
}

/**
 * Subscribes to same-tab custom events across all Path study tools and cross-tab `storage` events.
 * Safe during SSR (returns a no-op cleanup).
 */
export function subscribeStudyStorage(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onEvent = () => listener();
  window.addEventListener("storage", onEvent);
  for (const eventName of STUDY_WATCHED_EVENTS) {
    window.addEventListener(eventName, onEvent);
  }

  return () => {
    window.removeEventListener("storage", onEvent);
    for (const eventName of STUDY_WATCHED_EVENTS) {
      window.removeEventListener(eventName, onEvent);
    }
  };
}
