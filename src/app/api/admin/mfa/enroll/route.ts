import { NextResponse } from "next/server";
import { normalizeTotpQrCode } from "@/lib/admin/mfa";
import { createClient } from "@/lib/supabase/server";

const NO_STORE = { "cache-control": "no-store" } as const;

/**
 * Starts inline TOTP enrollment for a signed-in user at the `/admin` gate.
 * Cleans up any stale unverified TOTP factors so an abandoned setup never blocks a retry,
 * and falls back to `"verify"` mode if a verified TOTP factor already exists.
 */
export async function POST() {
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

  const { data: factorsData, error: listError } = await supabase.auth.mfa.listFactors();
  if (listError) {
    return NextResponse.json(
      {
        ok: false,
        error: "No hemos podido comprobar tu configuración de verificación. Inténtalo de nuevo.",
      },
      { status: 500, headers: NO_STORE },
    );
  }

  const verifiedTotp = factorsData?.totp.find((factor) => factor.status === "verified");
  if (verifiedTotp) {
    return NextResponse.json(
      { ok: true, mode: "verify" as const, factorId: verifiedTotp.id },
      { status: 200, headers: NO_STORE },
    );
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
    return NextResponse.json(
      {
        ok: false,
        error:
          "No hemos podido preparar el código de configuración ahora mismo. Inténtalo de nuevo.",
      },
      { status: 500, headers: NO_STORE },
    );
  }

  return NextResponse.json(
    {
      ok: true,
      mode: "enroll" as const,
      factorId: enrolled.id,
      qrCode: normalizeTotpQrCode(enrolled.totp.qr_code),
      secret: enrolled.totp.secret,
    },
    { status: 200, headers: NO_STORE },
  );
}
