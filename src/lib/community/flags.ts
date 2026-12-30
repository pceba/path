import type { SupabaseClient, User } from "@supabase/supabase-js";
import { failure } from "@/lib/http/json";
import { createClient } from "@/lib/supabase/server";

export type CommunityFlagKey = "community_questions" | "peer_practice" | "interview_debriefs";

export interface CommunityPublicAccessOptions {
  flag: CommunityFlagKey;
  disabledMessage: string;
  requireAuth?: false;
}

export interface CommunityAuthAccessOptions {
  flag: CommunityFlagKey;
  disabledMessage: string;
  requireAuth: true;
  unauthenticatedMessage: string;
}

export type CommunityPublicAccessResult =
  { ok: true; supabase: SupabaseClient } | { ok: false; response: Response };

export type CommunityAuthAccessResult =
  { ok: true; supabase: SupabaseClient; user: User } | { ok: false; response: Response };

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

/**
 * Initializes the request-scoped Supabase client, enforces a fail-closed community feature flag
 * (returning 503 when disabled or unconfigured), and optionally verifies an authenticated user
 * (returning 401 when unauthenticated).
 */
export async function requireCommunityAccess(
  options: CommunityAuthAccessOptions,
): Promise<CommunityAuthAccessResult>;
export async function requireCommunityAccess(
  options: CommunityPublicAccessOptions,
): Promise<CommunityPublicAccessResult>;
export async function requireCommunityAccess(
  options: CommunityAuthAccessOptions | CommunityPublicAccessOptions,
): Promise<CommunityAuthAccessResult | CommunityPublicAccessResult> {
  const supabase = await createClient();
  const enabled = await isCommunityFlagEnabled(supabase, options.flag);
  if (!enabled || !supabase) {
    return { ok: false, response: failure(503, options.disabledMessage) };
  }

  if (options.requireAuth) {
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      return { ok: false, response: failure(401, options.unauthenticatedMessage) };
    }
    return { ok: true, supabase, user: userData.user };
  }

  return { ok: true, supabase };
}
