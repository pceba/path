/**
 * Saves of a visitor without an account live in this browser only (`localStorage`), with the
 * same shape as a `saved_items` row. Storage can be missing or throw (private mode, blocked
 * cookies): every access is wrapped and the list just reads as empty.
 */
import { MAX_SAVED, type SavedItem } from "./types";
import { validateSaved } from "./validate";

export const STORAGE_KEY = "path.saved.v1";
const VERSION = 1;

/** Keep only valid entries, once per link; tolerate older, newer or hand-edited shapes. */
export function sanitizeStored(value: unknown): SavedItem[] {
  if (typeof value !== "object" || value === null) return [];
  const items = (value as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: SavedItem[] = [];
  for (const raw of items) {
    const checked = validateSaved(raw);
    if (!checked.ok || seen.has(checked.value.ref)) continue;
    seen.add(checked.value.ref);
    const at = (raw as { created_at?: unknown }).created_at;
    out.push({
      kind: "posting",
      ...checked.value,
      created_at: typeof at === "string" ? at : new Date().toISOString(),
    });
    if (out.length >= MAX_SAVED) break;
  }
  return out;
}

export function serialize(items: SavedItem[]): string {
  return JSON.stringify({ version: VERSION, items });
}

export function parseStored(raw: string | null): SavedItem[] {
  if (!raw) return [];
  try {
    return sanitizeStored(JSON.parse(raw));
  } catch {
    return [];
  }
}

export function loadLocal(): SavedItem[] {
  try {
    return parseStored(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Returns false when the browser refused to store (the UI warns that nothing will persist). */
export function saveLocal(items: SavedItem[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, serialize(items));
    return true;
  } catch {
    return false;
  }
}

export function clearLocal(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to clear */
  }
}

/** Newest first, one entry per link. Adding something already saved changes nothing. */
export function withSaved(items: SavedItem[], next: SavedItem): SavedItem[] {
  if (items.some((i) => i.ref === next.ref)) return items;
  return [next, ...items].slice(0, MAX_SAVED);
}

export function withoutSaved(items: SavedItem[], ref: string): SavedItem[] {
  return items.filter((i) => i.ref !== ref);
}
