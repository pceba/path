import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import type { AdminMfaGateState } from "./mfa";
import type { AdminRole } from "./types";

type AdminSessionResult =
  | { ok: false; reason: "unconfigured" | "unauthenticated" | "mfa_required" | "forbidden" }
  | {
      ok: true;
      userId: string;
      email: string | null;
      role: AdminRole;
      supabase: SupabaseClient;
    };

/**
 * Verifies that the current server request belongs to a signed-in admin with active MFA (aal2).
 * Always uses the user's own session cookies and anon key so PostgreSQL RLS remains authoritative.
 */
export async function getAdminSession(
  allowedRoles: readonly AdminRole[] = ["owner", "editor", "moderator", "support"],
): Promise<AdminSessionResult> {
  const supabase = await createClient();
  if (!supabase) return { ok: false, reason: "unconfigured" };

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return { ok: false, reason: "unauthenticated" };
  }

  const { data: aalData } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  if (aalData?.currentLevel !== "aal2") {
    return { ok: false, reason: "mfa_required" };
  }

  const { data: roleRow, error: roleError } = await supabase
    .from("admin_roles")
    .select("role")
    .eq("user_id", userData.user.id)
    .maybeSingle();

  if (roleError || !roleRow || !allowedRoles.includes(roleRow.role as AdminRole)) {
    return { ok: false, reason: "forbidden" };
  }

  return {
    ok: true,
    userId: userData.user.id,
    email: userData.user.email ?? null,
    role: roleRow.role as AdminRole,
    supabase,
  };
}

/**
 * Checks whether the signed-in user already has a verified TOTP factor so the `/admin` gate can
 * open directly on the 6-digit verification prompt or on the inline enrollment flow.
 */
export async function getAdminMfaGateState(): Promise<AdminMfaGateState> {
  const supabase = await createClient();
  if (!supabase) return { mode: "enroll", factorId: null };

  const { data, error } = await supabase.auth.mfa.listFactors();
  if (error || !data) return { mode: "enroll", factorId: null };

  const verifiedTotp = data.totp.find((factor) => factor.status === "verified");
  if (verifiedTotp) {
    return { mode: "verify", factorId: verifiedTotp.id };
  }

  return { mode: "enroll", factorId: null };
}
