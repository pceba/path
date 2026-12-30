import { unstable_cache } from "next/cache";
import { getSupabaseEnv, publicRestHeaders } from "@/lib/supabase/env";

export type CommunityFlagKey = "community_questions" | "peer_practice" | "interview_debriefs";

export const COMMUNITY_FLAGS_CACHE_TAG = "community-feature-flags";
export const COMMUNITY_FLAGS_TTL_SECONDS = 60;

type FlagMap = Partial<Record<string, boolean>>;

/**
 * Reads all rows from `public.feature_flags` via the cookie-free anon PostgREST endpoint.
 * Throws on unconfigured env, HTTP failures, invalid payloads, or network errors so
 * `unstable_cache` never stores a failed lookup.
 */
export async function fetchCommunityFlagsMap(fetcher: typeof fetch = fetch): Promise<FlagMap> {
  const env = getSupabaseEnv();
  if (!env) {
    throw new Error("Supabase environment is not configured");
  }

  const res = await fetcher(`${env.url}/rest/v1/feature_flags?select=key,enabled`, {
    headers: publicRestHeaders(env.anonKey),
    cache: "no-store",
  });
  if (!res.ok) {
    throw new Error(`feature_flags fetch failed (${res.status})`);
  }

  const rows: unknown = await res.json();
  if (!Array.isArray(rows)) {
    throw new Error("feature_flags fetch returned invalid payload");
  }

  const flags: FlagMap = {};
  for (const row of rows) {
    if (
      row &&
      typeof row === "object" &&
      typeof (row as { key?: unknown }).key === "string" &&
      typeof (row as { enabled?: unknown }).enabled === "boolean"
    ) {
      flags[(row as { key: string }).key] = (row as { enabled: boolean }).enabled;
    }
  }
  return flags;
}

const getCachedCommunityFlags = unstable_cache(
  async () => fetchCommunityFlagsMap(),
  ["community-feature-flags"],
  {
    revalidate: COMMUNITY_FLAGS_TTL_SECONDS,
    tags: [COMMUNITY_FLAGS_CACHE_TAG],
  },
);

/**
 * Checks whether a community feature flag is explicitly enabled in `public.feature_flags`.
 * Reads through a cookie-free anon PostgREST cache (60s TTL, tag-invalidated on admin updates)
 * and always defaults to `false` (fail-closed) when Supabase is unavailable or errors.
 */
export async function isCommunityFlagEnabled(key: CommunityFlagKey): Promise<boolean> {
  if (!getSupabaseEnv()) return false;
  try {
    const flags = await getCachedCommunityFlags();
    return flags[key] === true;
  } catch {
    return false;
  }
}
