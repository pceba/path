import type { Industry } from "@/lib/generated/Industry";
import { deriveNextStepFromChecklist } from "./derive";
import {
  EMPTY_DRAFT,
  INDUSTRY_SLUGS,
  LIMITS,
  STAGE_SLUGS,
  type ApplicationDraft,
  type ChecklistItem,
  type Stage,
} from "./types";

export type DraftErrors = Partial<Record<keyof ApplicationDraft, string>>;
type ValidationResult = { ok: true; value: ApplicationDraft } | { ok: false; errors: DraftErrors };
type ChecklistResult = { ok: true; value: ChecklistItem[] } | { ok: false; error: string };

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

export function isValidDate(value: string): boolean {
  if (!DATE_RE.test(value)) return false;
  const d = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

function isValidHttpsUrl(value: string): boolean {
  return /^https:\/\//i.test(value) && !/\s/.test(value) && URL.canParse(value);
}

/**
 * Resolves a stored `contact_url_or_email` into a safe `https://` or `mailto:` link descriptor.
 * Returns `null` when empty or not a valid https URL or email address.
 */
export function getContactHref(
  value: string | null | undefined,
): { href: string; external: boolean } | null {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (trimmed === "" || trimmed.length > LIMITS.contactUrlOrEmail) return null;
  if (isValidHttpsUrl(trimmed)) return { href: trimmed, external: true };
  if (EMAIL_RE.test(trimmed)) return { href: `mailto:${trimmed}`, external: false };
  return null;
}

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");

/** Validates a checklist array against the same bounds enforced by Postgres. */
export function validateChecklist(raw: unknown): ChecklistResult {
  if (raw === undefined || raw === null) return { ok: true, value: [] };
  if (!Array.isArray(raw)) return { ok: false, error: "La lista de pasos no es válida." };
  if (raw.length > LIMITS.checklistItems) {
    return {
      ok: false,
      error: `Puedes añadir como máximo ${LIMITS.checklistItems} pasos por candidatura.`,
    };
  }

  const out: ChecklistItem[] = [];
  const seenIds = new Set<string>();
  for (const entry of raw) {
    if (typeof entry !== "object" || entry === null) {
      return { ok: false, error: "La lista de pasos contiene un elemento no válido." };
    }
    const item = entry as Record<string, unknown>;
    const id = str(item.id);
    if (id === "" || id.length > LIMITS.checklistId || seenIds.has(id)) {
      return { ok: false, error: "La lista de pasos contiene un identificador no válido." };
    }
    seenIds.add(id);

    const text = str(item.text);
    if (text === "") {
      return { ok: false, error: "Cada paso debe tener un texto." };
    }
    if (text.length > LIMITS.checklistText) {
      return {
        ok: false,
        error: `Cada paso puede tener como máximo ${LIMITS.checklistText} caracteres.`,
      };
    }

    if (typeof item.done !== "boolean") {
      return { ok: false, error: "El estado de un paso no es válido." };
    }

    let dueOn: string | null = null;
    if (item.due_on !== undefined && item.due_on !== null) {
      if (typeof item.due_on !== "string") {
        return { ok: false, error: "La fecha límite de un paso no es válida." };
      }
      const trimmedDate = item.due_on.trim();
      if (trimmedDate !== "") {
        if (!isValidDate(trimmedDate)) {
          return { ok: false, error: "La fecha límite de un paso no es válida." };
        }
        dueOn = trimmedDate;
      }
    }

    out.push({ id, text, done: item.done, due_on: dueOn });
  }

  return { ok: true, value: out };
}

/**
 * Validates untrusted input (a form, localStorage, a server-action payload) against the same
 * limits the database enforces. Empty optional fields become `null`.
 */
export function validateDraft(input: unknown): ValidationResult {
  const v = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;
  const errors: DraftErrors = {};

  const optional = (
    key: "role" | "next_step" | "notes" | "contact_name" | "contact_role",
    max: number,
    label: string,
  ) => {
    const text = str(v[key]);
    if (text.length > max) errors[key] = `${label}: máximo ${max} caracteres.`;
    return text === "" ? null : text;
  };
  const date = (key: "applied_on" | "next_step_on") => {
    const text = str(v[key]);
    if (text === "") return null;
    if (!isValidDate(text)) errors[key] = "Fecha no válida.";
    return text;
  };

  const firm = str(v.firm);
  if (firm === "") errors.firm = "Escribe el nombre de la empresa.";
  else if (firm.length > LIMITS.firm) errors.firm = `Empresa: máximo ${LIMITS.firm} caracteres.`;

  const industryRaw = str(v.industry);
  let industry: Industry | null = null;
  if (industryRaw !== "") {
    if (INDUSTRY_SLUGS.includes(industryRaw as Industry)) industry = industryRaw as Industry;
    else errors.industry = "Sector no válido.";
  }

  const stageRaw = str(v.stage) || EMPTY_DRAFT.stage;
  let stage: Stage = EMPTY_DRAFT.stage;
  if (STAGE_SLUGS.includes(stageRaw as Stage)) stage = stageRaw as Stage;
  else errors.stage = "Fase no válida.";

  let url: string | null = null;
  const urlRaw = str(v.url);
  if (urlRaw !== "") {
    if (urlRaw.length > LIMITS.url) errors.url = `Enlace: máximo ${LIMITS.url} caracteres.`;
    else if (!isValidHttpsUrl(urlRaw)) errors.url = "El enlace debe empezar por https://";
    else url = urlRaw;
  }

  let contactUrlOrEmail: string | null = null;
  const contactUrlOrEmailRaw = str(v.contact_url_or_email);
  if (contactUrlOrEmailRaw !== "") {
    if (contactUrlOrEmailRaw.length > LIMITS.contactUrlOrEmail) {
      errors.contact_url_or_email = `Correo o perfil: máximo ${LIMITS.contactUrlOrEmail} caracteres.`;
    } else if (!isValidHttpsUrl(contactUrlOrEmailRaw) && !EMAIL_RE.test(contactUrlOrEmailRaw)) {
      errors.contact_url_or_email =
        "Introduce un correo válido o un enlace que empiece por https://";
    } else {
      contactUrlOrEmail = contactUrlOrEmailRaw;
    }
  }

  const checklistChecked = validateChecklist(v.checklist);
  const checklist = checklistChecked.ok ? checklistChecked.value : [];
  if (!checklistChecked.ok) errors.checklist = checklistChecked.error;

  const legacyNextStep = optional("next_step", LIMITS.nextStep, "Próximo paso");
  const legacyNextStepOn = date("next_step_on");
  const syncedNext =
    checklistChecked.ok && checklist.length > 0
      ? deriveNextStepFromChecklist(checklist)
      : { next_step: legacyNextStep, next_step_on: legacyNextStepOn };

  const value: ApplicationDraft = {
    firm,
    industry,
    role: optional("role", LIMITS.role, "Puesto"),
    stage,
    applied_on: date("applied_on"),
    next_step: syncedNext.next_step,
    next_step_on: syncedNext.next_step_on,
    checklist,
    url,
    notes: optional("notes", LIMITS.notes, "Notas"),
    contact_name: optional("contact_name", LIMITS.contactName, "Nombre del contacto"),
    contact_role: optional("contact_role", LIMITS.contactRole, "Rol o relación"),
    contact_url_or_email: contactUrlOrEmail,
  };
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, value };
}
