import type { User } from "@supabase/supabase-js";
import { getAdminSession } from "@/lib/admin/session";
import type { AdminRole } from "@/lib/admin/types";
import { failure, readJsonObject } from "@/lib/http/json";
import { createClient } from "@/lib/supabase/server";

type AdminSessionSuccess = Extract<Awaited<ReturnType<typeof getAdminSession>>, { ok: true }>;
type ServerSupabaseClient = NonNullable<Awaited<ReturnType<typeof createClient>>>;

export type AdminJsonMutationGuardResult =
  | { ok: true; session: AdminSessionSuccess; body: Record<string, unknown> }
  | { ok: false; response: Response };

export type SignedInSupabaseResult =
  { ok: true; supabase: ServerSupabaseClient; user: User } | { ok: false; response: Response };

/**
 * Verifies an active MFA-authenticated admin session for `allowedRoles` and parses the JSON
 * object request body with CSRF and Content-Type guards.
 */
export async function requireAdminJsonMutation(
  request: Request,
  allowedRoles: readonly AdminRole[],
): Promise<AdminJsonMutationGuardResult> {
  const session = await getAdminSession(allowedRoles);
  if (!session.ok) {
    const status =
      session.reason === "unconfigured" ? 503 : session.reason === "unauthenticated" ? 401 : 403;
    return {
      ok: false,
      response: failure(status, "Acceso denegado.", { reason: session.reason }),
    };
  }

  const read = await readJsonObject(request);
  if (!read.ok) {
    return { ok: false, response: read.response };
  }

  return { ok: true, session, body: read.body };
}

/**
 * Resolves the cookie-bound server Supabase client and verifies a signed-in user without
 * requiring `aal2`, used by the inline MFA enrollment and verification routes.
 */
export async function requireSignedInSupabase(): Promise<SignedInSupabaseResult> {
  const supabase = await createClient();
  if (!supabase) {
    return {
      ok: false,
      response: failure(503, "El servicio de acceso no está disponible en este entorno."),
    };
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return {
      ok: false,
      response: failure(401, "Tu sesión ha caducado. Vuelve a iniciar sesión para continuar."),
    };
  }

  return { ok: true, supabase, user: userData.user };
}
