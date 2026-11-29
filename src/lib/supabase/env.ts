/**
 * Public Supabase settings. Returns null when not configured so the site still builds and runs.
 * The URL is normalised to the project root: dashboards hand out both `https://x.supabase.co` and
 * `https://x.supabase.co/rest/v1/`, and a pasted suffix would otherwise double the REST path.
 */
export function getSupabaseEnv(): { url: string; anonKey: string } | null {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  if (!raw || !anonKey) return null;
  const url = raw.replace(/\/+$/, "").replace(/\/rest\/v1$/, "");
  return { url, anonKey };
}

/**
 * Headers for a direct PostgREST call with the public key. Legacy anon keys are JWTs and go in
 * both headers; the newer `sb_publishable_...` keys are not JWTs and are rejected as a Bearer
 * token, so they go in `apikey` only.
 */
export function publicRestHeaders(anonKey: string): Record<string, string> {
  return anonKey.startsWith("eyJ")
    ? { apikey: anonKey, Authorization: `Bearer ${anonKey}` }
    : { apikey: anonKey };
}

/** Bump when the legal texts (WS-D) change; stored with each consent. */
export { LEGAL_VERSIONS } from "@/app/(public)/legal/versions";
