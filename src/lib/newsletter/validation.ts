import { INDUSTRIES, type IndustrySlug } from "../../../content/catalog";
import { LEGAL_VERSIONS } from "@/app/(public)/legal/versions";

const ALLOWED_INDUSTRIES = new Set<IndustrySlug>(INDUSTRIES.map((i) => i.slug));

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type NewsletterFieldErrors = {
  email?: string;
  industries?: string;
  acceptedPrivacy?: string;
};

export type NewsletterInput = {
  email?: unknown;
  industries?: unknown;
  acceptedPrivacy?: unknown;
};

export type NewsletterValidatedData = {
  email: string;
  industries: IndustrySlug[];
  consentVersion: string;
};

export type NewsletterValidationResult =
  | { ok: true; data: NewsletterValidatedData }
  | { ok: false; error: string; fieldErrors: NewsletterFieldErrors };

/** Feature flag gate for Path Semanal. Off by default until the 2027 launch. */
export function isNewsletterEnabled(
  env: Record<string, string | undefined> = process.env,
): boolean {
  return env.NEXT_PUBLIC_NEWSLETTER_ENABLED === "true";
}

/** Validates confirmation and unsubscribe tokens before calling Supabase RPCs. */
export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** Validates and normalizes newsletter subscription payloads with Spanish error messages. */
export function validateNewsletterInput(input: NewsletterInput): NewsletterValidationResult {
  const fieldErrors: NewsletterFieldErrors = {};

  const rawEmail = typeof input.email === "string" ? input.email.trim().toLowerCase() : "";
  if (!rawEmail) {
    fieldErrors.email = "Introduce tu correo electrónico.";
  } else if (rawEmail.length > 254 || !EMAIL_RE.test(rawEmail)) {
    fieldErrors.email = "Ese correo electrónico no parece válido.";
  }

  const dedupedIndustries: IndustrySlug[] = [];
  if (!Array.isArray(input.industries)) {
    fieldErrors.industries = "Elige al menos una industria.";
  } else {
    let hasUnknown = false;
    const seen = new Set<IndustrySlug>();
    for (const item of input.industries) {
      if (typeof item !== "string" || !ALLOWED_INDUSTRIES.has(item as IndustrySlug)) {
        hasUnknown = true;
        break;
      }
      const slug = item as IndustrySlug;
      if (!seen.has(slug)) {
        seen.add(slug);
        dedupedIndustries.push(slug);
      }
    }

    if (hasUnknown) {
      fieldErrors.industries = "Elige solo industrias de la lista.";
    } else if (dedupedIndustries.length === 0) {
      fieldErrors.industries = "Elige al menos una industria.";
    }
  }

  if (input.acceptedPrivacy !== true) {
    fieldErrors.acceptedPrivacy = "Necesitas aceptar la política de privacidad.";
  }

  const errors = Object.values(fieldErrors).filter(Boolean);
  if (errors.length > 0) {
    return {
      ok: false,
      error: errors.length === 1 ? errors[0]! : "Revisa los campos marcados antes de continuar.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    data: {
      email: rawEmail,
      industries: dedupedIndustries,
      consentVersion: LEGAL_VERSIONS.privacy,
    },
  };
}
