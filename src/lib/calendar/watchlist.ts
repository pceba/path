import type { Programme } from "./types";

/** Browser localStorage key for watched programmes (zero cookies, zero tracking). */
export const WATCHLIST_STORAGE_KEY = "path:calendar-watchlist:v1";

/** Same-tab DOM event dispatched whenever the watchlist changes. */
export const WATCHLIST_EVENT = "path:calendar-watchlist-change";

const EMPTY: readonly string[] = Object.freeze([]);

type SnapshotCache = {
  storage: Storage | null;
  raw: string | null;
  value: readonly string[];
  memoryOnly: boolean;
};

let cache: SnapshotCache = {
  storage: null,
  raw: null,
  value: EMPTY,
  memoryOnly: false,
};

const fallbackListeners = new Set<() => void>();

/** Canonical key for a calendar programme (`${firm}::${programme}`). */
export function programmeKey(p: Pick<Programme, "firm" | "programme">): string {
  return `${p.firm}::${p.programme}`;
}

function dedupeKeys(values: readonly unknown[]): readonly string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of values) {
    if (typeof item !== "string") continue;
    const trimmed = item.trim();
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
  }
  return out.length === 0 ? EMPTY : Object.freeze(out);
}

/** Parse and sanitize a raw JSON string from localStorage. */
export function parseWatchlist(raw: string | null): readonly string[] {
  if (!raw) return EMPTY;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return EMPTY;
    return dedupeKeys(parsed);
  } catch {
    return EMPTY;
  }
}

function getStorage(): Storage | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function canUseWindowEvents(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.addEventListener === "function" &&
    typeof window.removeEventListener === "function" &&
    typeof window.dispatchEvent === "function" &&
    typeof Event === "function"
  );
}

function emitChange(): void {
  if (canUseWindowEvents()) {
    try {
      window.dispatchEvent(new Event(WATCHLIST_EVENT));
      return;
    } catch {
      /* fall through to in-memory listeners */
    }
  }
  fallbackListeners.forEach((listener) => listener());
}

/**
 * Read watched programme keys from `localStorage`.
 * Returns a referentially stable array when unchanged (safe for `useSyncExternalStore`).
 */
export function readWatchlist(): readonly string[] {
  const storage = getStorage();
  if (!storage) {
    if (cache.storage !== null) {
      cache = { storage: null, raw: null, value: EMPTY, memoryOnly: false };
    }
    return cache.value;
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(WATCHLIST_STORAGE_KEY);
  } catch {
    return cache.storage === storage ? cache.value : EMPTY;
  }

  if (cache.storage === storage && cache.raw === raw) {
    return cache.value;
  }

  const value = parseWatchlist(raw);
  cache = { storage, raw, value, memoryOnly: false };
  return value;
}

/**
 * Persist deduplicated programme keys to `localStorage` and notify subscribers.
 * Returns `false` when the browser blocks storage (e.g. private mode); keeps an in-memory
 * fallback for the current visit so the toggle still responds cleanly.
 */
export function saveWatchlist(keys: readonly string[]): boolean {
  const next = dedupeKeys(keys);
  const storage = getStorage();
  if (!storage) {
    cache = { storage: null, raw: null, value: next, memoryOnly: true };
    emitChange();
    return false;
  }

  const serialized = next.length === 0 ? null : JSON.stringify(next);
  try {
    if (serialized === null) {
      storage.removeItem(WATCHLIST_STORAGE_KEY);
    } else {
      storage.setItem(WATCHLIST_STORAGE_KEY, serialized);
    }
    cache = { storage, raw: serialized, value: next, memoryOnly: false };
    emitChange();
    return true;
  } catch {
    let currentRaw: string | null = null;
    try {
      currentRaw = storage.getItem(WATCHLIST_STORAGE_KEY);
    } catch {
      currentRaw = null;
    }
    cache = { storage, raw: currentRaw, value: next, memoryOnly: true };
    emitChange();
    return false;
  }
}

/** Check whether a programme key is currently watched. */
export function isWatched(key: string, items: readonly string[] = readWatchlist()): boolean {
  return items.includes(key);
}

/**
 * Toggle a programme key in the watchlist.
 * Returns whether the key is now watched, the updated list, and whether `localStorage` succeeded.
 */
export function toggleWatched(key: string): {
  watched: boolean;
  items: readonly string[];
  persisted: boolean;
} {
  const clean = key.trim();
  const current = readWatchlist();
  if (!clean) {
    return { watched: false, items: current, persisted: false };
  }
  const exists = current.includes(clean);
  const next = exists ? current.filter((item) => item !== clean) : [...current, clean];
  const persisted = saveWatchlist(next);
  return {
    watched: !exists,
    items: readWatchlist(),
    persisted,
  };
}

/** Remove all watched programmes from `localStorage`. */
export function clearWatchlist(): boolean {
  return saveWatchlist([]);
}

/** `useSyncExternalStore` client snapshot getter. */
export function getWatchlistSnapshot(): readonly string[] {
  return readWatchlist();
}

/** `useSyncExternalStore` server/hydration snapshot getter. */
export function getWatchlistServerSnapshot(): readonly string[] {
  return EMPTY;
}

/**
 * Subscribe to same-tab and cross-tab watchlist updates (`useSyncExternalStore`-compatible).
 * Safe to call during SSR (returns a no-op unsubscribe).
 */
export function subscribeWatchlist(listener: () => void): () => void {
  if (!canUseWindowEvents()) {
    fallbackListeners.add(listener);
    return () => {
      fallbackListeners.delete(listener);
    };
  }

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === WATCHLIST_STORAGE_KEY) {
      listener();
    }
  };

  window.addEventListener(WATCHLIST_EVENT, listener);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(WATCHLIST_EVENT, listener);
    window.removeEventListener("storage", onStorage);
  };
}
