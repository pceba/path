import type { SupabaseClient } from "@supabase/supabase-js";

export type CommunityFlagKey = "community_questions" | "peer_practice" | "interview_debriefs";

/**
 * Checks whether a community feature flag is explicitly enabled in `public.feature_flags`.
 * Always defaults to `false` (fail-closed) when Supabase is unavailable or the flag is absent.
 */
export async function isCommunityFlagEnabled(
  supabase: SupabaseClient | null,
  key: CommunityFlagKey,
): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase
    .from("feature_flags")
    .select("enabled")
    .eq("key", key)
    .maybeSingle();

  if (error || !data) return false;
  return data.enabled === true;
}
