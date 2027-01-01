import type { NextRequest } from "next/server";
import { mapMfaError, normalizeTotpCode } from "@/lib/admin/mfa";
import { isValidUuid } from "@/lib/admin/validation";
import { failure, readJsonObject, success } from "@/lib/http/json";
import { createClient } from "@/lib/supabase/server";

/**
 * Verifies a 6-digit TOTP code for the active signed-in admin through the cookie-bound server
 * Supabase client, upgrading the session cookie to `aal2` on success.
 */
export async function POST(request: NextRequest) {
  const read = await readJsonObject(request);
  if (!read.ok) return read.response;

  const supabase = await createClient();
  if (!supabase) {
    return failure(503, "El servicio de acceso no está disponible en este entorno.");
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return failure(401, "Tu sesión ha caducado. Vuelve a iniciar sesión para continuar.");
  }

  const { data: hasAdminRole, error: roleError } = await supabase.rpc("has_admin_role");
  if (roleError) {
    return failure(500, "No hemos podido comprobar tus permisos de acceso. Inténtalo de nuevo.");
  }
  if (hasAdminRole !== true) {
    return failure(403, "Tu cuenta no tiene un rol de administración asignado en Path.");
  }

  const { body } = read;

  const factorId = typeof body.factorId === "string" ? body.factorId.trim() : "";
  if (!isValidUuid(factorId)) {
    return failure(
      400,
      "No hemos encontrado la configuración de verificación. Recarga la página e inténtalo de nuevo.",
    );
  }

  const code = normalizeTotpCode(body.code);
  if (!code) {
    return failure(400, "Introduce un código de 6 dígitos de tu aplicación de autenticación.");
  }

  const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });

  if (verifyError) {
    const status = verifyError.status === 429 ? 429 : 400;
    return failure(status, mapMfaError(verifyError));
  }

  return success({});
}
