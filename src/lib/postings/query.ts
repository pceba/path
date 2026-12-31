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

export type PostingsResult =
  | { status: "ok"; postings: Posting[] }
  | { status: "unconfigured"; postings: [] }
  | { status: "error"; postings: [] };

/**
 * Live postings, newest first. Reads with the anon key (RLS only exposes active rows).
 * Distinguishes configured reads, unconfigured local/CI builds, and backend/network failures.
 */
export function fetchPostings(
  filters: Filters,
  fetcher: typeof fetch = fetch,
): Promise<PostingsResult> {
  return readPostings(buildQuery(filters), fetcher);
}

/** Maximum rows fetched per company profile before `companyByName` filters and slices to 5. */
export const COMPANY_POSTINGS_LIMIT = 20;

function boundCompanyLimit(limit: number): number {
  if (!Number.isFinite(limit)) return COMPANY_POSTINGS_LIMIT;
  return Math.min(Math.max(1, Math.trunc(limit)), COMPANY_POSTINGS_LIMIT);
}

/**
 * Query for the live postings of one firm (its canonical name plus aliases). Broad on purpose
 * (`ilike` on names longer than 3 chars): the caller keeps exact matches with `companyByName`.
 * Names of three letters or fewer ("EY", "BCG", "PwC") must use `eq`, or they would match half
 * the table.
 */
export function buildCompaniesQuery(
  names: readonly string[],
  limit: number = COMPANY_POSTINGS_LIMIT,
): string {
  const clean = [...new Set(names.map((n) => n.replace(/["\\*%()]/g, "").trim()).filter(Boolean))];
  if (clean.length === 0) return "";
  const terms = clean.map((n) => (n.length > 3 ? `company.ilike."*${n}*"` : `company.eq."${n}"`));
  return new URLSearchParams({
    select: COLUMNS,
    active: "eq.true",
    order: "posted_at.desc.nullslast,first_seen_at.desc",
    limit: String(boundCompanyLimit(limit)),
    or: `(${terms.join(",")})`,
  }).toString();
}

/** Fetches active postings for one company's names/aliases with a bounded limit and 30m cache. */
export async function fetchCompaniesPostings(
  names: readonly string[],
  limit: number = COMPANY_POSTINGS_LIMIT,
  fetcher: typeof fetch = fetch,
): Promise<Posting[]> {
  const query = buildCompaniesQuery(names, limit);
  if (!query) return [];
  const result = await readPostings(query, fetcher);
  return result.postings;
}

async function readPostings(query: string, fetcher: typeof fetch): Promise<PostingsResult> {
  const source = postingsSource();
  if (!source) return { status: "unconfigured", postings: [] };
  try {
    const res = await fetcher(`${source.url}/rest/v1/postings?${query}`, {
      headers: source.headers,
      next: { revalidate: 1800 },
    });
    if (!res.ok) {
      // Status only (no URL, no key), so an empty /ofertas is diagnosable in the host's logs.
      console.error("postings fetch failed", { status: res.status });
      return { status: "error", postings: [] };
    }
    const rows: unknown = await res.json();
    if (!Array.isArray(rows)) {
      console.error("postings fetch returned invalid payload");
      return { status: "error", postings: [] };
    }
    return { status: "ok", postings: rows as Posting[] };
  } catch (err) {
    console.error("postings fetch errored", { name: err instanceof Error ? err.name : "unknown" });
    return { status: "error", postings: [] };
  }
}
