/**
 * Browser-only storage for followed employers when signed out (`localStorage` under
 * `path.followed.v1`). Client-safe: does not import full company prose so bundle budgets stay low.
 * Every access is wrapped so private mode or blocked storage reads as empty without throwing.
 */
import {
  COMPANY_KIND_MAX,
  COMPANY_NAME_MAX,
  COMPANY_SLUG_RE,
  FOLLOWED_STORAGE_KEY,
  MAX_FOLLOWED,
  type FollowedCompany,
} from "./companies-types";

export { FOLLOWED_STORAGE_KEY };
const VERSION = 1;

function parseLocalEntry(
  raw: unknown,
): { ref: string; data: FollowedCompany["data"]; created_at: string } | null {
  if (typeof raw !== "object" || raw === null) return null;
  const r = raw as Record<string, unknown>;
  const ref = typeof r.ref === "string" ? r.ref.trim() : "";
  if (!COMPANY_SLUG_RE.test(ref)) return null;
  const data =
    typeof r.data === "object" && r.data !== null ? (r.data as Record<string, unknown>) : {};
  const name = typeof data.name === "string" ? data.name.trim().slice(0, COMPANY_NAME_MAX) : "";
  const kind = typeof data.kind === "string" ? data.kind.trim().slice(0, COMPANY_KIND_MAX) : "";
  if (!name) return null;
  const at = r.created_at;
  return {
    ref,
    data: { name, kind },
    created_at: typeof at === "string" ? at : new Date().toISOString(),
  };
}

/** Keep only valid entries, once per slug; tolerate older, newer or hand-edited shapes. */
export function sanitizeStoredFollowed(value: unknown): FollowedCompany[] {
  if (typeof value !== "object" || value === null) return [];
  const items = (value as { items?: unknown }).items;
  if (!Array.isArray(items)) return [];
  const seen = new Set<string>();
  const out: FollowedCompany[] = [];
  for (const raw of items) {
    const parsed = parseLocalEntry(raw);
    if (!parsed || seen.has(parsed.ref)) continue;
    seen.add(parsed.ref);
    out.push({ kind: "company", ...parsed });
    if (out.length >= MAX_FOLLOWED) break;
  }
  return out;
}

export function serializeFollowed(items: FollowedCompany[]): string {
  return JSON.stringify({ version: VERSION, items });
}

export function parseStoredFollowed(raw: string | null): FollowedCompany[] {
  if (!raw) return [];
  try {
    return sanitizeStoredFollowed(JSON.parse(raw));
  } catch {
    return [];
  }
}

/** Returns false when the browser refused to store (the UI warns that nothing will persist). */
export function saveLocalFollowed(items: FollowedCompany[]): boolean {
  try {
    window.localStorage.setItem(FOLLOWED_STORAGE_KEY, serializeFollowed(items));
    return true;
  } catch {
    return false;
  }
}

export function clearLocalFollowed(): void {
  try {
    window.localStorage.removeItem(FOLLOWED_STORAGE_KEY);
  } catch {
    /* nothing to clear */
  }
}

/** Newest first, one entry per slug. Following an already followed company changes nothing. */
export function withFollowed(items: FollowedCompany[], next: FollowedCompany): FollowedCompany[] {
  if (items.some((i) => i.ref === next.ref)) return items;
  return [next, ...items].slice(0, MAX_FOLLOWED);
}

export function withoutFollowed(items: FollowedCompany[], slug: string): FollowedCompany[] {
  return items.filter((i) => i.ref !== slug);
}
