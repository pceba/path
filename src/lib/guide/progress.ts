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

type GuideProgressMap = Record<string, string[]>;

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

type ProgressCache = {
  raw: string | null;
  map: GuideProgressMap;
  snapshots: Map<string, string>;
};

let progressCache: ProgressCache | null = null;

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function getCachedProgress(): ProgressCache | null {
  const storage = getStorage();
  if (!storage) return null;
  let raw: string | null;
  try {
    raw = storage.getItem(GUIDE_PROGRESS_KEY);
  } catch {
    return null;
  }
  if (progressCache && progressCache.raw === raw) {
    return progressCache;
  }
  progressCache = {
    raw,
    map: parseProgress(raw),
    snapshots: new Map<string, string>(),
  };
  return progressCache;
}

function writeAllProgress(map: GuideProgressMap): void {
  const storage = getStorage();
  if (!storage) return;
  try {
    if (Object.keys(map).length === 0) {
      storage.removeItem(GUIDE_PROGRESS_KEY);
      progressCache = { raw: null, map: {}, snapshots: new Map() };
    } else {
      const raw = JSON.stringify(map);
      storage.setItem(GUIDE_PROGRESS_KEY, raw);
      progressCache = { raw, map: { ...map }, snapshots: new Map() };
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
  const cached = getCachedProgress();
  return cached ? { ...cached.map } : {};
}

/** Returns the read chapter slugs for a given industry. */
export function getReadChapters(industrySlug: string): string[] {
  if (!isSafeKey(industrySlug)) return [];
  const chapters = getCachedProgress()?.map[industrySlug];
  return chapters ? [...chapters] : [];
}

/**
 * Primitive snapshot for `useSyncExternalStore`, so React can compare with `Object.is`
 * without allocating unstable array references between renders.
 */
export function getReadSnapshot(industrySlug: string): string {
  if (!isSafeKey(industrySlug)) return "";
  const cached = getCachedProgress();
  if (!cached) return "";
  const existing = cached.snapshots.get(industrySlug);
  if (existing !== undefined) return existing;
  const snapshot = (cached.map[industrySlug] ?? []).join("\u001f");
  cached.snapshots.set(industrySlug, snapshot);
  return snapshot;
}

/** Parses a snapshot produced by `getReadSnapshot` back into chapter slugs. */
export function splitReadSnapshot(snapshot: string): string[] {
  return snapshot ? snapshot.split("\u001f") : [];
}

/**
 * Marks a chapter as read for an industry. No-op when already recorded.
 * Returns the updated list of read slugs for that industry.
 */
export function markChapterRead(industrySlug: string, chapterSlug: string): string[] {
  if (!isSafeKey(industrySlug) || !chapterSlug) return [];
  const map = readAllProgress();
  const current = map[industrySlug] ?? [];
  if (current.includes(chapterSlug)) return [...current];
  const updated = [...current, chapterSlug];
  map[industrySlug] = updated;
  writeAllProgress(map);
  recordStudyActivity();
  notifyProgressChange(industrySlug);
  return [...updated];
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
