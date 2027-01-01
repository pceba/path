import { SUBMISSION_KINDS, type SubmissionKind } from "@/lib/admin/types";

export const DEFAULT_SUBMISSION_KIND: SubmissionKind = "correccion";

/**
 * Resolves the optional `?tipo=` query parameter on `/contribuir` into a valid
 * `SubmissionKind`, falling back to `"correccion"` when missing or unknown.
 */
export function resolveSubmissionKind(raw: string | string[] | undefined): SubmissionKind {
  const candidate = (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase() ?? "";
  if (SUBMISSION_KINDS.includes(candidate as SubmissionKind)) {
    return candidate as SubmissionKind;
  }
  return DEFAULT_SUBMISSION_KIND;
}

export type SubmissionFieldErrors = Partial<
  Record<
    "kind" | "title" | "details" | "organization" | "industrySlug" | "url" | "contactEmail",
    string
  >
>;

export type SubmissionOutcome =
  | { ok: true; id: string | null; message: string }
  | { ok: false; error: string; fieldErrors: SubmissionFieldErrors };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readString(obj: Record<string, unknown> | null, key: string): string | null {
  if (!obj) return null;
  const val = obj[key];
  return typeof val === "string" && val.trim().length > 0 ? val.trim() : null;
}

function readFieldErrors(obj: Record<string, unknown> | null): SubmissionFieldErrors {
  if (!obj || !isRecord(obj.fieldErrors)) return {};
  const out: SubmissionFieldErrors = {};
  for (const field of [
    "kind",
    "title",
    "details",
    "organization",
    "industrySlug",
    "url",
    "contactEmail",
  ] as const) {
    const msg = obj.fieldErrors[field];
    if (typeof msg === "string" && msg.trim().length > 0) {
      out[field] = msg.trim();
    }
  }
  return out;
}

/**
 * Maps HTTP responses from `POST /api/submissions` into localized Spanish UI state.
 */
export function parseSubmissionResponse(status: number, body: unknown): SubmissionOutcome {
  const obj = isRecord(body) ? body : null;

  if (status === 201 || status === 202) {
    return {
      ok: true,
      id: readString(obj, "id"),
      message:
        "Hemos recibido tu envío. Lo revisaremos en la bandeja editorial antes de publicarlo en Path.",
    };
  }

  const serverError = readString(obj, "error");

  if (status === 400) {
    return {
      ok: false,
      error: serverError ?? "Revisa los campos marcados antes de enviar.",
      fieldErrors: readFieldErrors(obj),
    };
  }

  if (status === 429) {
    return {
      ok: false,
      error:
        serverError ?? "Hemos recibido demasiados envíos en la última hora. Inténtalo más tarde.",
      fieldErrors: {},
    };
  }

  if (status === 503) {
    return {
      ok: false,
      error: serverError ?? "La bandeja de envíos no está disponible ahora mismo.",
      fieldErrors: {},
    };
  }

  return {
    ok: false,
    error: serverError ?? "No pudimos registrar tu envío ahora mismo. Inténtalo más tarde.",
    fieldErrors: {},
  };
}

export interface LengthCounterState {
  trimmedLength: number;
  max: number;
  tone: "neutral" | "warn";
  statusMessage: string;
}

/**
 * Computes live character counter state for SubmissionForm fields.
 * Uses trimmed length to stay aligned with `validateSubmissionInput` and only emits
 * `statusMessage` when crossing a minimum or approaching/reaching maximum threshold,
 * preventing per-keystroke screen-reader announcements.
 */
export function getLengthCounterState(
  value: string,
  options: { min: number; max: number; touched: boolean; minWarning: string },
): LengthCounterState {
  const trimmedLength = value.trim().length;
  const { min, max, touched, minWarning } = options;
  const warnThreshold = Math.ceil(max * 0.9);

  if (touched && trimmedLength < min) {
    return {
      trimmedLength,
      max,
      tone: "warn",
      statusMessage: minWarning,
    };
  }

  if (trimmedLength >= max) {
    return {
      trimmedLength,
      max,
      tone: "warn",
      statusMessage: `Has alcanzado el límite de ${max} caracteres.`,
    };
  }

  if (trimmedLength >= warnThreshold) {
    return {
      trimmedLength,
      max,
      tone: "warn",
      statusMessage: `Te estás acercando al límite de ${max} caracteres.`,
    };
  }

  return {
    trimmedLength,
    max,
    tone: "neutral",
    statusMessage: "",
  };
}
