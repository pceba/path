const TOTP_CODE_RE = /^\d{6}$/;

export type AdminMfaGateMode = "enroll" | "verify";

export interface AdminMfaGateState {
  mode: AdminMfaGateMode;
  factorId: string | null;
}

/**
 * Strips whitespace and hyphens from a user-entered TOTP code and validates that it is exactly
 * 6 ASCII digits.
 */
export function normalizeTotpCode(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const compact = raw.replace(/[\s-]+/g, "");
  return TOTP_CODE_RE.test(compact) ? compact : null;
}

/**
 * Normalizes a Supabase TOTP QR SVG payload into a base64 data URI so unencoded `#` characters
 * inside inline SVG attributes never truncate rendering in `<img src={...} />`.
 */
export function normalizeTotpQrCode(raw: string): string {
  const utf8Prefix = "data:image/svg+xml;utf-8,";
  if (raw.startsWith(utf8Prefix)) {
    const payload = raw.slice(utf8Prefix.length);
    if (payload.trimStart().startsWith("<")) {
      return `data:image/svg+xml;base64,${Buffer.from(payload, "utf8").toString("base64")}`;
    }
    return raw;
  }
  if (raw.trimStart().startsWith("<svg")) {
    return `data:image/svg+xml;base64,${Buffer.from(raw, "utf8").toString("base64")}`;
  }
  return raw;
}

/** Formats a base32 TOTP secret in readable 4-character groups for manual entry. */
export function formatManualSecret(secret: string): string {
  const clean = secret.replace(/\s+/g, "").toUpperCase();
  return clean.match(/.{1,4}/g)?.join(" ") ?? clean;
}

interface MfaErrorLike {
  code?: string | null;
  status?: number | null;
  message?: string | null;
}

/** Maps Supabase Auth MFA errors to plain, actionable Spanish messages without internal jargon. */
export function mapMfaError(error: MfaErrorLike | null | undefined): string {
  const code = error?.code?.toLowerCase() ?? "";
  const message = error?.message?.toLowerCase() ?? "";
  const status = error?.status ?? 0;

  if (status === 429 || code === "over_request_rate_limit") {
    return "Has hecho demasiados intentos seguidos. Espera un momento y vuelve a probar.";
  }
  if (code === "mfa_challenge_expired" || message.includes("expired")) {
    return "El código ha caducado. Espera al siguiente código de tu aplicación e inténtalo de nuevo.";
  }
  if (code === "mfa_factor_not_found" || message.includes("factor not found")) {
    return "Esta configuración de verificación ya no está activa. Genera un código QR nuevo e inténtalo de nuevo.";
  }
  if (
    code === "mfa_verification_failed" ||
    status === 422 ||
    message.includes("invalid") ||
    message.includes("incorrect")
  ) {
    return "El código no es válido o ya ha caducado. Comprueba los 6 dígitos de tu aplicación e inténtalo de nuevo.";
  }
  return "No hemos podido comprobar el código ahora mismo. Inténtalo de nuevo en unos segundos.";
}
