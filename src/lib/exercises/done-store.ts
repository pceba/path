/**
 * Lightweight browser-local completion store for the 7 interactive industry exercises.
 * Kept separate from `simulators.ts` so hubs and cards never bundle simulator math helpers.
 */

import { recordStudyActivity } from "@/lib/study/activity";

export const EXERCISE_DONE_KEY = "path:exercise-done.v1";
export const EXERCISE_DONE_EVENT = "path:exercise-done-change";

/**
 * Sanitizes raw JSON from localStorage into a deduplicated list of exercise slugs.
 * Never throws on malformed or unexpected values.
 */
export function parseDoneExercises(raw: string | null | undefined): string[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const seen = new Set<string>();
    const out: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string") continue;
      const slug = item.trim();
      if (!slug || slug.includes(",") || seen.has(slug)) continue;
      seen.add(slug);
      out.push(slug);
    }
    return out;
  } catch {
    return [];
  }
}

/** Reads completed exercise slugs from localStorage (SSR- and private-mode-safe). */
export function getDoneExercises(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return parseDoneExercises(window.localStorage.getItem(EXERCISE_DONE_KEY));
  } catch {
    return [];
  }
}

/** Primitive snapshot string suitable for React's useSyncExternalStore. */
export function getDoneExercisesSnapshot(): string {
  return getDoneExercises().join(",");
}

/** Splits a primitive snapshot returned by getDoneExercisesSnapshot back into slugs. */
export function splitDoneExercisesSnapshot(snapshot: string): string[] {
  if (!snapshot) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of snapshot.split(",")) {
    const slug = part.trim();
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    out.push(slug);
  }
  return out;
}

function notifyExerciseDoneChange(): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(EXERCISE_DONE_EVENT));
  } catch {
    // Ignore environments where CustomEvent dispatch is restricted.
  }
}

/** Marks an industry exercise slug as completed locally and notifies subscribers. */
export function markExerciseDone(slug: string): string[] {
  const cleaned = slug.trim();
  const current = getDoneExercises();
  if (!cleaned || cleaned.includes(",")) return current;
  if (current.includes(cleaned)) return current;
  const next = [...current, cleaned];
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(EXERCISE_DONE_KEY, JSON.stringify(next));
    } catch {
      // Private browsing / quota errors: fail silently without crashing UI.
    }
    recordStudyActivity();
    notifyExerciseDoneChange();
  }
  return next;
}

/** Clears all locally stored completed exercises and notifies subscribers. */
export function resetExerciseDone(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(EXERCISE_DONE_KEY);
  } catch {
    // Ignore storage access errors.
  }
  notifyExerciseDoneChange();
}

/**
 * Subscribes to both same-tab completion updates and cross-tab localStorage updates.
 * Safe to pass directly as the subscribe argument to useSyncExternalStore.
 */
export function subscribeExerciseDone(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  const onCustom = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === EXERCISE_DONE_KEY) {
      listener();
    }
  };

  window.addEventListener(EXERCISE_DONE_EVENT, onCustom);
  window.addEventListener("storage", onStorage);

  return () => {
    window.removeEventListener(EXERCISE_DONE_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}
