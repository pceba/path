/**
 * Local-only reading progress for industry guides.
 *
 * Stored in `localStorage` under `path:guide-read` as `{ [industrySlug]: string[] }`.
 * Never sent over the network, safe during SSR, private browsing and with corrupted JSON,
 * and broadcasts a window event so sibling client islands stay in sync.
 */

import { recordStudyActivity } from "@/lib/study/activity";

export const GUIDE_PROGRESS_KEY = "path:guide-read";
export const GUIDE_PROGRESS_EVENT = "path:guide-read-change";

export type GuideProgressMap = Record<string, string[]>;

const UNSAFE_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function isSafeKey(key: string): boolean {
  return key.length > 0 && !UNSAFE_KEYS.has(key);
}

/** Parses raw JSON into a sanitized map of industry slug to deduplicated chapter slugs. */
export function parseProgress(raw: string | null | undefined): GuideProgressMap {
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: GuideProgressMap = {};
    for (const [industry, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (!isSafeKey(industry) || !Array.isArray(value)) continue;
      const seen = new Set<string>();
      const chapters: string[] = [];
      for (const item of value) {
        if (typeof item === "string" && item.length > 0 && !seen.has(item)) {
          seen.add(item);
          chapters.push(item);
        }
      }
      if (chapters.length > 0) out[industry] = chapters;
    }
    return out;
  } catch {
    return {};
  }
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function writeAllProgress(map: GuideProgressMap): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (Object.keys(map).length === 0) {
      storage.removeItem(GUIDE_PROGRESS_KEY);
    } else {
      storage.setItem(GUIDE_PROGRESS_KEY, JSON.stringify(map));
    }
  } catch {
    // Private browsing or quota exceeded: degrade silently.
  }
}

function notifyProgressChange(industrySlug: string): void {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(GUIDE_PROGRESS_EVENT, { detail: { industrySlug } }));
  } catch {
    // Ignore environments without CustomEvent support.
  }
}

/** Reads the full stored progress map. Returns `{}` on SSR, errors or corrupted data. */
export function readAllProgress(): GuideProgressMap {
  const storage = getStorage();
  if (!storage) return {};
  try {
    return parseProgress(storage.getItem(GUIDE_PROGRESS_KEY));
  } catch {
    return {};
  }
}

/** Returns the read chapter slugs for a given industry. */
export function getReadChapters(industrySlug: string): string[] {
  if (!isSafeKey(industrySlug)) return [];
  return readAllProgress()[industrySlug] ?? [];
}

/**
 * Primitive snapshot for `useSyncExternalStore`, so React can compare with `Object.is`
 * without allocating unstable array references between renders.
 */
export function getReadSnapshot(industrySlug: string): string {
  return getReadChapters(industrySlug).join("\u001f");
}

/** Parses a snapshot produced by `getReadSnapshot` back into chapter slugs. */
export function splitReadSnapshot(snapshot: string): string[] {
  return snapshot ? snapshot.split("\u001f") : [];
}

/** True when `chapterSlug` is marked read for `industrySlug`. */
export function isChapterRead(industrySlug: string, chapterSlug: string): boolean {
  return getReadChapters(industrySlug).includes(chapterSlug);
}

/**
 * Marks a chapter as read for an industry. No-op when already recorded.
 * Returns the updated list of read slugs for that industry.
 */
export function markChapterRead(industrySlug: string, chapterSlug: string): string[] {
  if (!isSafeKey(industrySlug) || !chapterSlug) return [];
  const map = readAllProgress();
  const current = map[industrySlug] ?? [];
  if (current.includes(chapterSlug)) return current;
  const updated = [...current, chapterSlug];
  map[industrySlug] = updated;
  writeAllProgress(map);
  recordStudyActivity();
  notifyProgressChange(industrySlug);
  return updated;
}

/** Clears local reading progress for a single industry. */
export function resetIndustryProgress(industrySlug: string): void {
  if (!isSafeKey(industrySlug)) return;
  const map = readAllProgress();
  if (!(industrySlug in map)) return;
  delete map[industrySlug];
  writeAllProgress(map);
  notifyProgressChange(industrySlug);
}

/**
 * Subscribes to progress updates in the same tab (custom event) and across tabs (`storage` event).
 * Safe on SSR (returns a no-op cleanup).
 */
export function subscribeGuideProgress(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onCustom = () => listener();
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === GUIDE_PROGRESS_KEY) {
      listener();
    }
  };
  window.addEventListener(GUIDE_PROGRESS_EVENT, onCustom);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(GUIDE_PROGRESS_EVENT, onCustom);
    window.removeEventListener("storage", onStorage);
  };
}

/** Counts how many of the known `chapters` are in `readSlugs` (ignores unknown slugs). */
export function countReadChapters(
  chapters: readonly { slug: string }[],
  readSlugs: readonly string[],
): number {
  if (readSlugs.length === 0) return 0;
  const set = new Set(readSlugs);
  let count = 0;
  for (const chapter of chapters) {
    if (set.has(chapter.slug)) count += 1;
  }
  return count;
}

/** Returns the first chapter in `chapters` not present in `readSlugs`, or undefined if all read. */
export function nextUnreadChapter<T extends { slug: string }>(
  chapters: readonly T[],
  readSlugs: readonly string[],
): T | undefined {
  const set = new Set(readSlugs);
  return chapters.find((chapter) => !set.has(chapter.slug));
}
