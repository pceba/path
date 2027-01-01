import type { NextRequest } from "next/server";
import { requireSignedInSupabase } from "@/lib/admin/api";
import { mapMfaError, normalizeTotpCode } from "@/lib/admin/mfa";
import { isValidUuid } from "@/lib/admin/validation";
import { failure, success } from "@/lib/http/json";

/**
 * Verifies a 6-digit TOTP code for the active signed-in user through the cookie-bound server
 * Supabase client, upgrading the session cookie to `aal2` on success.
 */
export async function POST(request: NextRequest) {
  const auth = await requireSignedInSupabase();
  if (!auth.ok) return auth.response;
  const { supabase } = auth;

  let body: Record<string, unknown>;
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return failure(400, "La solicitud no tiene un formato válido.");
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return failure(400, "La solicitud no tiene un formato válido.");
  }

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
