import { getSupabaseEnv, publicRestHeaders } from "@/lib/supabase/env";
import type { Filters, Posting } from "./types";

export const PAGE_SIZE = 60;
/**
 * Every field of the engine's `Posting` (src/lib/generated/Posting.ts) plus what the database adds.
 * `/encaje` hands these rows to the Rust engine, whose serde parse rejects a missing field, so a
 * column dropped here breaks ranking in production only (postings.test.ts guards the list).
 */
export const COLUMNS =
  "id,source,external_id,source_url,company,title,location,city,remote,level,industry,posted_at,first_seen_at";

/** PostgREST query string for the filters. Values come from `parseFilters`, never raw input. */
export function buildQuery(filters: Filters): string {
  const q = new URLSearchParams({
    select: COLUMNS,
    active: "eq.true",
    order: "posted_at.desc.nullslast,first_seen_at.desc",
    limit: String(PAGE_SIZE),
  });
  if (filters.industry) q.set("industry", `eq.${filters.industry}`);
  if (filters.level) q.set("level", `eq.${filters.level}`);
  if (filters.city) q.set("city", `eq.${filters.city}`);
  if (filters.remote) q.set("remote", "eq.true");
  return q.toString();
}

/**
 * Where postings are read from. `E2E_POSTGREST_URL` is server-only and set by
 * `playwright.config.ts` for one extra `next start`, which then reads fictional rows from
 * `e2e/mock-postgrest.mjs`: CI has no Supabase, and this is how the real fetch -> page -> WASM path
 * gets tested before deploy. It is ignored on Vercel.
 */
function postingsSource(): { url: string; headers: Record<string, string> } | null {
  const mock = process.env.E2E_POSTGREST_URL?.trim();
  if (mock && !process.env.VERCEL) return { url: mock.replace(/\/+$/, ""), headers: {} };
  const env = getSupabaseEnv();
  return env ? { url: env.url, headers: publicRestHeaders(env.anonKey) } : null;
}

/**
 * Live postings, newest first. Reads with the anon key (RLS only exposes active rows). Returns an
 * empty list when Supabase is not configured or unreachable, so the page always renders.
 */
export async function fetchPostings(
  filters: Filters,
  fetcher: typeof fetch = fetch,
): Promise<Posting[]> {
  const source = postingsSource();
  if (!source) return [];
  try {
    const res = await fetcher(`${source.url}/rest/v1/postings?${buildQuery(filters)}`, {
      headers: source.headers,
      next: { revalidate: 1800 },
    });
    if (!res.ok) {
      // Status only (no URL, no key), so an empty /ofertas is diagnosable in the host's logs.
      console.error("postings fetch failed", { status: res.status });
      return [];
    }
    const rows: unknown = await res.json();
    return Array.isArray(rows) ? (rows as Posting[]) : [];
  } catch (err) {
    console.error("postings fetch errored", { name: err instanceof Error ? err.name : "unknown" });
    return [];
  }
}
