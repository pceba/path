/**
 * Client-side CSV parser, header auto-mapper, value normalizer, formula sanitizer and
 * deduplicator for the application tracker. Zero external dependencies; everything runs in
 * browser memory.
 */
import type { Industry } from "@/lib/generated/Industry";
import { INDUSTRY_LABELS } from "@/lib/postings/types";
import { normalizeSearchText } from "./insights";
import {
  EMPTY_DRAFT,
  INDUSTRY_SLUGS,
  MAX_IMPORT,
  STAGES,
  type Application,
  type ApplicationDraft,
  type Stage,
} from "./types";
import { isValidDate, validateDraft, type DraftErrors } from "./validate";

/** 1 MB client-side safety cap for uploaded CSV files. */
export const MAX_CSV_BYTES = 1_000_000;

export type CsvDelimiter = "," | ";";
export type DraftField =
  | "firm"
  | "industry"
  | "role"
  | "stage"
  | "applied_on"
  | "next_step"
  | "next_step_on"
  | "url"
  | "notes";
export type ColumnMapping = (DraftField | "")[];

export interface CsvFieldMeta {
  key: DraftField;
  label: string;
  required?: boolean;
}

export const CSV_FIELDS: readonly CsvFieldMeta[] = [
  { key: "firm", label: "Empresa", required: true },
  { key: "industry", label: "Sector" },
  { key: "role", label: "Puesto" },
  { key: "stage", label: "Fase" },
  { key: "applied_on", label: "Fecha de envío" },
  { key: "next_step", label: "Próximo paso" },
  { key: "next_step_on", label: "Fecha del paso" },
  { key: "url", label: "Enlace" },
  { key: "notes", label: "Notas" },
];

export interface ParsedCsv {
  delimiter: CsvDelimiter;
  headers: string[];
  rows: string[][];
}

/** Strips a leading UTF-8 BOM if present. */
export function stripBom(text: string): string {
  return text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
}

/**
 * Auto-detects comma vs semicolon delimiter by inspecting the first logical row outside quotes.
 * Semicolon wins when it appears strictly more often than comma (common in Spanish Excel exports).
 */
export function detectDelimiter(rawText: string): CsvDelimiter {
  const text = stripBom(rawText);
  let inQuotes = false;
  let commas = 0;
  let semicolons = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (inQuotes && text[i + 1] === '"') {
        i++;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (!inQuotes) {
      if (ch === "\r" || ch === "\n") {
        if (commas > 0 || semicolons > 0) break;
        continue;
      }
      if (ch === ",") commas++;
      else if (ch === ";") semicolons++;
    }
  }

  return semicolons > commas ? ";" : ",";
}

/**
 * Zero-dependency RFC 4180 CSV parser supporting UTF-8 BOM, comma/semicolon delimiters,
 * quoted fields, doubled-quote escapes, and embedded CR/LF/CRLF line breaks.
 */
export function parseCsv(rawText: string, explicitDelimiter?: CsvDelimiter): ParsedCsv {
  const text = stripBom(rawText);
  const delimiter = explicitDelimiter ?? detectDelimiter(text);
  const records: string[][] = [];

  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  let fieldStart = true;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (fieldStart && ch === '"') {
      inQuotes = true;
      fieldStart = false;
      continue;
    }

    if (ch === delimiter) {
      row.push(field);
      field = "";
      fieldStart = true;
      continue;
    }

    if (ch === "\r" || ch === "\n") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      records.push(row);
      row = [];
      field = "";
      fieldStart = true;
      continue;
    }

    field += ch;
    fieldStart = false;
  }

  // Push final field/row if there is trailing content without a final newline.
  if (row.length > 0 || field.length > 0) {
    row.push(field);
    records.push(row);
  }

  const nonEmpty = records.filter((r) => r.some((cell) => cell.trim() !== ""));
  if (nonEmpty.length === 0) {
    return { delimiter, headers: [], rows: [] };
  }

  const headers = nonEmpty[0]!.map((h) => sanitizeCell(h, false));
  const rows = nonEmpty.slice(1);
  return { delimiter, headers, rows };
}

/**
 * Strips a single leading apostrophe placed by `csvCell` before spreadsheet formula triggers
 * (`=`, `+`, `-`, `@`, `\t`, `\r`) and removes unsafe ASCII control characters.
 */
export function sanitizeCell(value: string, allowNewlines = false): string {
  let text = value;
  if (/^'[=+\-@\t\r]/.test(text)) {
    text = text.slice(1);
  }
  // Remove NUL and unsafe ASCII control characters (keeping \n when allowNewlines is true).
  if (allowNewlines) {
    text = text.replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  } else {
    text = text.replace(/[\u0000-\u001F\u007F]/g, " ");
  }
  // Neutralize leading tab/CR control characters before trimming.
  text = text.replace(/^[\t\r]+/, "");
  return text.trim();
}

function normalizeHeaderKey(header: string): string {
  return normalizeSearchText(header.replace(/[_-]+/g, " "));
}

/** Ordered synonyms for header auto-detection (Path, Excel ES, Google Sheets, Simplify, Teal, Huntr). */
const HEADER_SYNONYMS: Record<DraftField, readonly string[]> = {
  firm: [
    "empresa",
    "company",
    "company name",
    "firma",
    "organization",
    "organisation",
    "employer",
    "compania",
    "entidad",
  ],
  industry: ["sector", "industry", "industria", "area", "vertical", "department", "departamento"],
  role: [
    "puesto",
    "puesto o programa",
    "role",
    "position",
    "job title",
    "title",
    "position title",
    "role title",
    "job",
    "cargo",
    "vacante",
    "programa",
  ],
  stage: [
    "fase",
    "stage",
    "status",
    "estado",
    "application status",
    "current status",
    "list",
    "column",
    "columna",
    "etapa",
  ],
  applied_on: [
    "fecha de envio",
    "fecha envio",
    "date applied",
    "applied date",
    "applied on",
    "applied",
    "fecha de solicitud",
    "fecha solicitud",
    "fecha aplicacion",
    "submission date",
    "date submitted",
    "submitted",
    "fecha",
  ],
  next_step: [
    "proximo paso",
    "siguiente paso",
    "next step",
    "next action",
    "follow up",
    "siguiente accion",
    "paso",
  ],
  next_step_on: [
    "fecha del paso",
    "fecha proximo paso",
    "next step date",
    "follow up date",
    "deadline",
    "due date",
    "fecha limite",
    "interview date",
    "fecha entrevista",
  ],
  url: [
    "enlace",
    "enlace a la oferta",
    "url",
    "link",
    "job url",
    "job link",
    "posting url",
    "posting link",
    "job posting",
    "job posting url",
    "application url",
    "website",
    "web",
    "oferta",
  ],
  notes: [
    "notas",
    "notes",
    "comments",
    "comentarios",
    "observaciones",
    "description",
    "descripcion",
    "details",
    "detalles",
    "memo",
  ],
};

/** Auto-maps CSV headers to `ApplicationDraft` fields, assigning each target field at most once. */
export function autoMapHeaders(headers: readonly string[]): ColumnMapping {
  const normalized = headers.map(normalizeHeaderKey);
  const mapping: ColumnMapping = headers.map(() => "");
  const assignedFields = new Set<DraftField>();

  // Pass 1: exact match against synonym lists (in field order).
  for (let col = 0; col < normalized.length; col++) {
    const key = normalized[col]!;
    if (!key) continue;
    for (const { key: field } of CSV_FIELDS) {
      if (assignedFields.has(field)) continue;
      if (HEADER_SYNONYMS[field].includes(key)) {
        mapping[col] = field;
        assignedFields.add(field);
        break;
      }
    }
  }

  return mapping;
}

const STAGE_SYNONYMS: Record<Stage, readonly string[]> = {
  interes: [
    "me interesa",
    "interes",
    "interesado",
    "interesada",
    "saved",
    "wishlist",
    "bookmarked",
    "interested",
    "to apply",
    "por enviar",
    "pendiente",
    "guardar",
    "guardada",
    "draft",
    "borrador",
  ],
  enviada: [
    "enviada",
    "enviado",
    "applied",
    "submitted",
    "application submitted",
    "sent",
    "in review",
    "under review",
    "recibida",
    "postulada",
    "solicitud enviada",
  ],
  pruebas: [
    "pruebas",
    "prueba",
    "test",
    "tests",
    "online test",
    "assessment",
    "online assessment",
    "oa",
    "case",
    "caso",
    "caso practico",
    "challenge",
    "coding challenge",
    "technical test",
    "reto",
    "prueba tecnica",
    "prueba online",
  ],
  entrevista: [
    "entrevista",
    "entrevistas",
    "interview",
    "interviewing",
    "interviews",
    "phone screen",
    "screening",
    "screen",
    "onsite",
    "on site",
    "final round",
    "ronda final",
    "superday",
    "partner interview",
    "hr interview",
    "technical interview",
    "entrevista tecnica",
  ],
  oferta: [
    "oferta",
    "offer",
    "offer received",
    "offer accepted",
    "accepted",
    "aceptada",
    "aceptado",
  ],
  descartada: [
    "descartada",
    "descartado",
    "rejected",
    "rechazada",
    "rechazado",
    "withdrawn",
    "retirada",
    "closed",
    "declined",
    "ghosted",
    "no seleccionado",
    "no seleccionada",
    "archived",
    "archivada",
  ],
};

/** Normalizes Spanish/English stage labels to Path `Stage` slugs. Empty defaults to `interes`. */
export function normalizeStage(raw: string): string {
  const cleaned = normalizeSearchText(raw.replace(/[_-]+/g, " "));
  if (!cleaned) return EMPTY_DRAFT.stage;
  for (const { slug, label } of STAGES) {
    if (cleaned === slug || cleaned === normalizeSearchText(label)) return slug;
    if (STAGE_SYNONYMS[slug].includes(cleaned)) return slug;
  }
  return raw.trim();
}

const INDUSTRY_SYNONYMS: Record<Industry, readonly string[]> = {
  consulting: [
    "consulting",
    "consultoria",
    "management consulting",
    "strategy consulting",
    "mbb",
    "advisory",
  ],
  ai: ["ai", "ia", "inteligencia artificial", "artificial intelligence", "machine learning", "ml"],
  "data-science": [
    "data science",
    "data-science",
    "ciencia de datos",
    "data",
    "analytics",
    "data analytics",
  ],
  "private-equity": [
    "private equity",
    "private-equity",
    "pe",
    "venture capital",
    "vc",
    "capital riesgo",
  ],
  "investment-banking": [
    "investment banking",
    "investment-banking",
    "banca de inversion",
    "ib",
    "banking",
    "banca",
    "m&a",
    "finance",
    "finanzas",
  ],
  "big-law": ["big law", "big-law", "derecho", "legal", "law", "abogacia", "law firm"],
  entrepreneurship: ["entrepreneurship", "emprendimiento", "startup", "startups", "founder"],
};

/**
 * Normalizes Spanish `INDUSTRY_LABELS`, engine slugs, and common English equivalents.
 * Unrecognized optional industry values return `null` so external exports do not fail rows.
 */
export function normalizeIndustry(raw: string): Industry | null {
  const cleaned = normalizeSearchText(raw.replace(/[_-]+/g, " "));
  if (!cleaned) return null;
  for (const slug of INDUSTRY_SLUGS) {
    if (cleaned === slug || cleaned === normalizeSearchText(INDUSTRY_LABELS[slug])) return slug;
    if (INDUSTRY_SYNONYMS[slug].includes(cleaned)) return slug;
  }
  return null;
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Normalizes ISO (`YYYY-MM-DD`, ISO timestamps), European (`DD/MM/YYYY`, `DD-MM-YYYY`,
 * `DD.MM.YYYY`), `YYYY/MM/DD`, and unambiguous US (`MM/DD/YYYY` when day > 12) dates.
 * Returns `""` for empty input or the original trimmed string if invalid (for `validateDraft`).
 */
export function normalizeDate(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  // ISO date or ISO timestamp: YYYY-MM-DD or YYYY/MM/DD (with optional time)
  const isoMatch = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[T\s].*)?$/.exec(trimmed);
  if (isoMatch) {
    const candidate = `${isoMatch[1]}-${pad2(Number(isoMatch[2]))}-${pad2(Number(isoMatch[3]))}`;
    return isValidDate(candidate) ? candidate : trimmed;
  }

  // European DD/MM/YYYY (default when ambiguous) or unambiguous US MM/DD/YYYY
  const dmyMatch = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})(?:\s.*)?$/.exec(trimmed);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    const year = dmyMatch[3]!;
    let day = first;
    let month = second;
    if (first <= 12 && second > 12) {
      // Unambiguous US MM/DD/YYYY (e.g. 03/25/2026)
      month = first;
      day = second;
    }
    const candidate = `${year}-${pad2(month)}-${pad2(day)}`;
    return isValidDate(candidate) ? candidate : trimmed;
  }

  return trimmed;
}

/** Normalizes HTTPS URL scheme casing; leaves invalid URLs untouched so `validateDraft` flags them. */
export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https:\/\//i.test(trimmed)) {
    return `https://${trimmed.slice(8)}`;
  }
  return trimmed;
}

function firmRoleKey(firm: string, role: string | null): string {
  return `${normalizeSearchText(firm)}\u0000${normalizeSearchText(role ?? "")}`;
}

export type PreviewRowStatus = "ready" | "duplicate" | "invalid" | "overflow";

export interface PreviewRow {
  rowNumber: number;
  status: PreviewRowStatus;
  draft: ApplicationDraft | null;
  firmDisplay: string;
  roleDisplay: string | null;
  stageDisplay: string;
  industryDisplay: Industry | null;
  appliedOnDisplay: string | null;
  errors: DraftErrors;
  duplicateReason?: "url" | "firm_role";
}

export interface ImportPreviewSummary {
  totalRows: number;
  readyCount: number;
  duplicateCount: number;
  invalidCount: number;
  overflowCount: number;
  toImport: ApplicationDraft[];
  rows: PreviewRow[];
  hasFirmColumn: boolean;
}

/**
 * Applies column mapping, normalization, validation, deduplication, and the `MAX_IMPORT` cap
 * to parsed CSV rows.
 */
export function buildImportPreview(
  parsed: ParsedCsv,
  mapping: ColumnMapping,
  existingItems: readonly Pick<Application, "firm" | "role" | "url">[],
  options: { skipDuplicates: boolean; maxImport?: number } = { skipDuplicates: true },
): ImportPreviewSummary {
  const maxImport = options.maxImport ?? MAX_IMPORT;
  const hasFirmColumn = mapping.includes("firm");

  const seenUrls = new Set<string>();
  const seenFirmRoles = new Set<string>();
  for (const item of existingItems) {
    if (item.url) seenUrls.add(item.url);
    seenFirmRoles.add(firmRoleKey(item.firm, item.role));
  }

  const rows: PreviewRow[] = [];
  const toImport: ApplicationDraft[] = [];
  let duplicateCount = 0;
  let invalidCount = 0;
  let overflowCount = 0;

  for (let i = 0; i < parsed.rows.length; i++) {
    const rawRow = parsed.rows[i]!;
    const rawValues: Partial<Record<DraftField, string>> = {};

    for (let col = 0; col < mapping.length; col++) {
      const field = mapping[col];
      if (!field) continue;
      const cell = rawRow[col] ?? "";
      rawValues[field] = sanitizeCell(cell, field === "notes");
    }

    const candidate = {
      firm: rawValues.firm ?? "",
      industry: normalizeIndustry(rawValues.industry ?? ""),
      role: rawValues.role ?? "",
      stage: normalizeStage(rawValues.stage ?? ""),
      applied_on: normalizeDate(rawValues.applied_on ?? ""),
      next_step: rawValues.next_step ?? "",
      next_step_on: normalizeDate(rawValues.next_step_on ?? ""),
      url: normalizeUrl(rawValues.url ?? ""),
      notes: rawValues.notes ?? "",
    };

    const checked = validateDraft(candidate);
    if (!checked.ok) {
      invalidCount++;
      rows.push({
        rowNumber: i + 2, // 1-based including header row
        status: "invalid",
        draft: null,
        firmDisplay: candidate.firm || "(Sin empresa)",
        roleDisplay: candidate.role || null,
        stageDisplay: candidate.stage,
        industryDisplay: candidate.industry,
        appliedOnDisplay: candidate.applied_on || null,
        errors: checked.errors,
      });
      continue;
    }

    const draft = checked.value;
    const urlDup = draft.url !== null && seenUrls.has(draft.url);
    const key = firmRoleKey(draft.firm, draft.role);
    const firmRoleDup = seenFirmRoles.has(key);
    const isDuplicate = urlDup || firmRoleDup;
    const duplicateReason = urlDup ? "url" : firmRoleDup ? "firm_role" : undefined;

    if (isDuplicate) {
      duplicateCount++;
      if (options.skipDuplicates) {
        rows.push({
          rowNumber: i + 2,
          status: "duplicate",
          draft,
          firmDisplay: draft.firm,
          roleDisplay: draft.role,
          stageDisplay: draft.stage,
          industryDisplay: draft.industry,
          appliedOnDisplay: draft.applied_on,
          errors: {},
          duplicateReason,
        });
        continue;
      }
    }

    if (toImport.length >= maxImport) {
      overflowCount++;
      rows.push({
        rowNumber: i + 2,
        status: "overflow",
        draft,
        firmDisplay: draft.firm,
        roleDisplay: draft.role,
        stageDisplay: draft.stage,
        industryDisplay: draft.industry,
        appliedOnDisplay: draft.applied_on,
        errors: {},
        duplicateReason,
      });
      continue;
    }

    if (draft.url) seenUrls.add(draft.url);
    seenFirmRoles.add(key);
    toImport.push(draft);

    rows.push({
      rowNumber: i + 2,
      status: "ready",
      draft,
      firmDisplay: draft.firm,
      roleDisplay: draft.role,
      stageDisplay: draft.stage,
      industryDisplay: draft.industry,
      appliedOnDisplay: draft.applied_on,
      errors: {},
      duplicateReason,
    });
  }

  return {
    totalRows: parsed.rows.length,
    readyCount: toImport.length,
    duplicateCount,
    invalidCount,
    overflowCount,
    toImport,
    rows,
    hasFirmColumn,
  };
}

/** Formats a clear Spanish tú summary message for announcements and status notices. */
export function formatImportSummary(counts: {
  imported: number;
  skippedDuplicates: number;
  invalid: number;
  overflow?: number;
}): string {
  const base =
    counts.imported === 1
      ? "Has importado 1 candidatura"
      : `Has importado ${counts.imported} candidaturas`;
  const parts: string[] = [];
  if (counts.skippedDuplicates > 0) {
    parts.push(
      counts.skippedDuplicates === 1
        ? "1 duplicada omitida"
        : `${counts.skippedDuplicates} duplicadas omitidas`,
    );
  }
  if (counts.invalid > 0) {
    parts.push(counts.invalid === 1 ? "1 fila con errores" : `${counts.invalid} filas con errores`);
  }
  if (counts.overflow && counts.overflow > 0) {
    parts.push(
      counts.overflow === 1
        ? "1 fila fuera del límite de 200"
        : `${counts.overflow} filas fuera del límite de 200`,
    );
  }
  return parts.length > 0 ? `${base} (${parts.join(", ")}).` : `${base}.`;
}
