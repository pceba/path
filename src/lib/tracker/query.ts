import type { SupabaseClient } from "@supabase/supabase-js";
import { sanitizeTrackedRefs, type TrackedRef } from "./tracked-refs";

/**
 * Fetches only the compact fields (`url`, `firm`, `role`, `stage`) needed to show tracked status
 * on discovery surfaces. Expects an already authenticated RLS-scoped Supabase client.
 */
export async function fetchTrackedRefs(supabase: SupabaseClient): Promise<TrackedRef[]> {
  const { data, error } = await supabase
    .from("applications")
    .select("url, firm, role, stage")
    .order("updated_at", { ascending: false });
  if (error || !data) return [];
  return sanitizeTrackedRefs(data);
}
