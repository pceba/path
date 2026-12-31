import { NextResponse, type NextRequest } from "next/server";
import { mapMfaError, normalizeTotpCode } from "@/lib/admin/mfa";
import { isValidUuid } from "@/lib/admin/validation";
import { createClient } from "@/lib/supabase/server";

const NO_STORE = { "cache-control": "no-store" } as const;

/**
 * Verifies a 6-digit TOTP code for the active signed-in user through the cookie-bound server
 * Supabase client, upgrading the session cookie to `aal2` on success.
 */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json(
      { ok: false, error: "El servicio de acceso no está disponible en este entorno." },
      { status: 503, headers: NO_STORE },
    );
  }

  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) {
    return NextResponse.json(
      { ok: false, error: "Tu sesión ha caducado. Vuelve a iniciar sesión para continuar." },
      { status: 401, headers: NO_STORE },
    );
  }

  let body: Record<string, unknown>;
  try {
    const parsed = (await request.json()) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json(
        { ok: false, error: "La solicitud no tiene un formato válido." },
        { status: 400, headers: NO_STORE },
      );
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { ok: false, error: "La solicitud no tiene un formato válido." },
      { status: 400, headers: NO_STORE },
    );
  }

  const factorId = typeof body.factorId === "string" ? body.factorId.trim() : "";
  if (!isValidUuid(factorId)) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "No hemos encontrado la configuración de verificación. Recarga la página e inténtalo de nuevo.",
      },
      { status: 400, headers: NO_STORE },
    );
  }

  const code = normalizeTotpCode(body.code);
  if (!code) {
    return NextResponse.json(
      { ok: false, error: "Introduce un código de 6 dígitos de tu aplicación de autenticación." },
      { status: 400, headers: NO_STORE },
    );
  }

  const { error: verifyError } = await supabase.auth.mfa.challengeAndVerify({
    factorId,
    code,
  });

  if (verifyError) {
    const status = verifyError.status === 429 ? 429 : 400;
    return NextResponse.json(
      { ok: false, error: mapMfaError(verifyError) },
      { status, headers: NO_STORE },
    );
  }

  return NextResponse.json({ ok: true }, { status: 200, headers: NO_STORE });
}
