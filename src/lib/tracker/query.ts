import type { SupabaseClient } from "@supabase/supabase-js";
import {
  sanitizeTrackedApplications,
  type TrackedApplicationSummary,
} from "./tracked-applications";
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

/**
 * Fetches compact tracked application rows (`id`, `firm`, `role`, `industry`, `stage`) for static
 * tool routes such as `/preparacion/cv/revisar`. Expects an already authenticated RLS client.
 */
export async function fetchTrackedApplications(
  supabase: SupabaseClient,
): Promise<TrackedApplicationSummary[]> {
  const { data, error } = await supabase
    .from("applications")
    .select("id, firm, role, industry, stage")
    .order("updated_at", { ascending: false });
  if (error || !data) return [];
  return sanitizeTrackedApplications(data);
}
