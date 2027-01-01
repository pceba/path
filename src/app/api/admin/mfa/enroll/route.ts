import type { NextRequest } from "next/server";
import { normalizeTotpQrCode } from "@/lib/admin/mfa";
import { failure, success, validateJsonRequest } from "@/lib/http/json";
import { createClient } from "@/lib/supabase/server";

/**
 * Starts inline TOTP enrollment for a signed-in admin at the `/admin` gate.
 * Cleans up any stale unverified TOTP factors so an abandoned setup never blocks a retry,
 * and falls back to `"verify"` mode if a verified TOTP factor already exists.
 */
export async function POST(request: NextRequest) {
  const guardResponse = validateJsonRequest(request);
  if (guardResponse) return guardResponse;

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

  const { data: factorsData, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) {
    return failure(
      500,
      "No hemos podido comprobar tu configuración de verificación. Inténtalo de nuevo.",
    );
  }

  const verifiedTotp = factorsData?.totp.find((factor) => factor.status === "verified");
  if (verifiedTotp) {
    return success({ mode: "verify" as const, factorId: verifiedTotp.id });
  }

  const staleUnverified = (factorsData?.all ?? []).filter(
    (factor) => factor.factor_type === "totp" && factor.status === "unverified",
  );
  for (const factor of staleUnverified) {
    await supabase.auth.mfa.unenroll({ factorId: factor.id });
  }

  const { data: enrolled, error: enrollError } = await supabase.auth.mfa.enroll({
    factorType: "totp",
    friendlyName: "Path Admin",
    issuer: "Path",
  });

  if (enrollError || !enrolled?.id || !enrolled.totp?.qr_code || !enrolled.totp?.secret) {
    return failure(
      500,
      "No hemos podido preparar el código de configuración ahora mismo. Inténtalo de nuevo.",
    );
  }

  return success({
    mode: "enroll" as const,
    factorId: enrolled.id,
    qrCode: normalizeTotpQrCode(enrolled.totp.qr_code),
    secret: enrolled.totp.secret,
  });
}
