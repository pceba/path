import {
  FLAG_ENVIRONMENTS,
  SUBMISSION_KINDS,
  SUBMISSION_STATUSES,
  VALID_INDUSTRY_SLUGS,
  type FlagEnvironment,
  type SubmissionKind,
  type SubmissionStatus,
  type ValidIndustrySlug,
} from "./types";

const HTTPS_URL_RE = /^https:\/\/[^\s]+$/i;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FLAG_KEY_RE = /^[a-z][a-z0-9_]{1,62}$/;

interface ValidatedSubmissionInput {
  kind: SubmissionKind;
  title: string;
  details: string;
  organization: string | null;
  industrySlug: ValidIndustrySlug | null;
  url: string | null;
  contactEmail: string | null;
}

export type ValidationResult<T> =
  { ok: true; value: T } | { ok: false; error: string; fieldErrors?: Record<string, string> };

function asTrimmedString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export function validateSubmissionInput(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedSubmissionInput> {
  const fieldErrors: Record<string, string> = {};

  const kind = asTrimmedString(raw.kind);
  if (!SUBMISSION_KINDS.includes(kind as SubmissionKind)) {
    fieldErrors.kind = "Selecciona un tipo de envío válido.";
  }

  const title = asTrimmedString(raw.title);
  if (title.length < 3 || title.length > 160) {
    fieldErrors.title = "El título debe tener entre 3 y 160 caracteres.";
  }

  const details = asTrimmedString(raw.details);
  if (details.length < 10 || details.length > 2000) {
    fieldErrors.details = "Describe el envío con entre 10 y 2000 caracteres.";
  }

  const organizationRaw = asTrimmedString(raw.organization);
  if (organizationRaw.length > 120) {
    fieldErrors.organization = "El nombre de la organización no puede superar 120 caracteres.";
  }

  const industryRaw = asTrimmedString(raw.industrySlug ?? raw.industry_slug);
  if (industryRaw && !VALID_INDUSTRY_SLUGS.includes(industryRaw as ValidIndustrySlug)) {
    fieldErrors.industrySlug = "La industria indicada no es válida.";
  }

  const urlRaw = asTrimmedString(raw.url);
  if (urlRaw && (!HTTPS_URL_RE.test(urlRaw) || urlRaw.length > 500)) {
    fieldErrors.url = "La URL debe empezar por https:// y tener menos de 500 caracteres.";
  }

  const emailRaw = asTrimmedString(raw.contactEmail ?? raw.contact_email).toLowerCase();
  if (emailRaw && (!EMAIL_RE.test(emailRaw) || emailRaw.length > 254)) {
    fieldErrors.contactEmail = "Introduce un correo de contacto válido.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      error: "Revisa los campos marcados antes de enviar.",
      fieldErrors,
    };
  }

  return {
    ok: true,
    value: {
      kind: kind as SubmissionKind,
      title,
      details,
      organization: organizationRaw || null,
      industrySlug: (industryRaw || null) as ValidIndustrySlug | null,
      url: urlRaw || null,
      contactEmail: emailRaw || null,
    },
  };
}

export function isValidUuid(value: string): boolean {
  return UUID_RE.test(value);
}

export function isValidFlagKey(value: string): boolean {
  return FLAG_KEY_RE.test(value);
}

interface ValidatedSubmissionReview {
  status: SubmissionStatus;
  reviewNote?: string | null;
}

export function validateSubmissionReview(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedSubmissionReview> {
  const status = asTrimmedString(raw.status);
  if (!SUBMISSION_STATUSES.includes(status as SubmissionStatus)) {
    return { ok: false, error: "Estado de revisión no válido." };
  }

  const hasReviewNote = raw.reviewNote !== undefined || raw.review_note !== undefined;
  const rawNote = raw.reviewNote !== undefined ? raw.reviewNote : raw.review_note;
  const reviewNote = asTrimmedString(rawNote);

  if (reviewNote.length > 500) {
    return { ok: false, error: "La nota de revisión no puede superar 500 caracteres." };
  }

  if (status === "rejected" && reviewNote.length < 5) {
    return {
      ok: false,
      error: "Al rechazar un envío es obligatorio indicar un motivo breve (mínimo 5 caracteres).",
    };
  }

  return {
    ok: true,
    value: {
      status: status as SubmissionStatus,
      ...(hasReviewNote ? { reviewNote: reviewNote || null } : {}),
    },
  };
}

interface ValidatedFlagUpdate {
  enabled: boolean;
  environments?: FlagEnvironment[];
  note?: string;
}

export function validateFlagUpdate(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedFlagUpdate> {
  if (typeof raw.enabled !== "boolean") {
    return { ok: false, error: "El campo enabled debe ser booleano." };
  }

  let environments: FlagEnvironment[] | undefined;
  if (raw.environments !== undefined) {
    if (!Array.isArray(raw.environments) || raw.environments.length === 0) {
      return { ok: false, error: "Indica al menos un entorno válido." };
    }
    const deduped = [...new Set(raw.environments.map((item) => asTrimmedString(item)))];
    if (
      deduped.length === 0 ||
      deduped.some((env) => !FLAG_ENVIRONMENTS.includes(env as FlagEnvironment))
    ) {
      return { ok: false, error: "Alguno de los entornos indicados no es válido." };
    }
    environments = deduped as FlagEnvironment[];
  }

  let note: string | undefined;
  if (raw.note !== undefined) {
    if (typeof raw.note !== "string") {
      return { ok: false, error: "La nota debe ser texto." };
    }
    const trimmed = raw.note.trim();
    if (trimmed.length > 300) {
      return { ok: false, error: "La nota no puede superar 300 caracteres." };
    }
    note = trimmed;
  }

  return {
    ok: true,
    value: {
      enabled: raw.enabled,
      ...(environments ? { environments } : {}),
      ...(note !== undefined ? { note } : {}),
    },
  };
}
