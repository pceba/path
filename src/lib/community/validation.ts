import { VALID_INDUSTRY_SLUGS, type ValidIndustrySlug } from "@/lib/admin/types";
import { isValidUuid, type ValidationResult } from "@/lib/admin/validation";
import {
  DEBRIEF_ROLE_LEVELS,
  REPORT_CATEGORIES,
  REPORT_TARGET_TYPES,
  type DebriefRoleLevel,
  type ReportCategory,
  type ReportTargetType,
} from "./types";

const FIRM_SLUG_RE = /^[a-z0-9][a-z0-9-]{1,62}$/;

function asTrimmed(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export interface ValidatedQuestionInput {
  industrySlug: ValidIndustrySlug;
  title: string;
  body: string;
}

export function validateQuestionInput(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedQuestionInput> {
  const fieldErrors: Record<string, string> = {};
  const industrySlug = asTrimmed(raw.industrySlug ?? raw.industry_slug);
  if (!VALID_INDUSTRY_SLUGS.includes(industrySlug as ValidIndustrySlug)) {
    fieldErrors.industrySlug = "Selecciona una industria válida.";
  }

  const title = asTrimmed(raw.title);
  if (title.length < 10 || title.length > 160) {
    fieldErrors.title = "El título debe tener entre 10 y 160 caracteres.";
  }

  const body = asTrimmed(raw.body);
  if (body.length < 20 || body.length > 4000) {
    fieldErrors.body = "El texto debe tener entre 20 y 4000 caracteres.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Revisa los campos de tu pregunta.", fieldErrors };
  }

  return {
    ok: true,
    value: { industrySlug: industrySlug as ValidIndustrySlug, title, body },
  };
}

export interface ValidatedReportInput {
  targetType: ReportTargetType;
  targetId: string;
  category: ReportCategory;
  details: string;
}

export function validateReportInput(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedReportInput> {
  const fieldErrors: Record<string, string> = {};
  const targetType = asTrimmed(raw.targetType ?? raw.target_type);
  if (!REPORT_TARGET_TYPES.includes(targetType as ReportTargetType)) {
    fieldErrors.targetType = "Tipo de contenido no válido.";
  }

  const targetId = asTrimmed(raw.targetId ?? raw.target_id);
  if (!isValidUuid(targetId)) {
    fieldErrors.targetId = "Identificador de contenido no válido.";
  }

  const category = asTrimmed(raw.category);
  if (!REPORT_CATEGORIES.includes(category as ReportCategory)) {
    fieldErrors.category = "Selecciona un motivo de aviso válido.";
  }

  const details = asTrimmed(raw.details);
  if (details.length < 10 || details.length > 1000) {
    fieldErrors.details = "Explica el motivo con entre 10 y 1000 caracteres.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Revisa los campos del aviso.", fieldErrors };
  }

  return {
    ok: true,
    value: {
      targetType: targetType as ReportTargetType,
      targetId,
      category: category as ReportCategory,
      details,
    },
  };
}

export interface ValidatedDebriefInput {
  firmSlug: string;
  industrySlug: ValidIndustrySlug;
  roleLevel: DebriefRoleLevel;
  processYear: number;
  roundsCount: number;
  difficulty: number;
  summary: string;
}

export function validateDebriefInput(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedDebriefInput> {
  const fieldErrors: Record<string, string> = {};
  const firmSlug = asTrimmed(raw.firmSlug ?? raw.firm_slug).toLowerCase();
  if (!FIRM_SLUG_RE.test(firmSlug)) {
    fieldErrors.firmSlug = "Indica un slug de empresa válido (minúsculas y guiones).";
  }

  const industrySlug = asTrimmed(raw.industrySlug ?? raw.industry_slug);
  if (!VALID_INDUSTRY_SLUGS.includes(industrySlug as ValidIndustrySlug)) {
    fieldErrors.industrySlug = "Selecciona una industria válida.";
  }

  const roleLevel = asTrimmed(raw.roleLevel ?? raw.role_level);
  if (!DEBRIEF_ROLE_LEVELS.includes(roleLevel as DebriefRoleLevel)) {
    fieldErrors.roleLevel = "Indica si fue prácticas, graduado o junior.";
  }

  const processYear = Number(raw.processYear ?? raw.process_year);
  if (!Number.isInteger(processYear) || processYear < 2024 || processYear > 2035) {
    fieldErrors.processYear = "Indica un año de proceso válido.";
  }

  const roundsCount = Number(raw.roundsCount ?? raw.rounds_count);
  if (!Number.isInteger(roundsCount) || roundsCount < 1 || roundsCount > 12) {
    fieldErrors.roundsCount = "El número de rondas debe estar entre 1 y 12.";
  }

  const difficulty = Number(raw.difficulty);
  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5) {
    fieldErrors.difficulty = "La dificultad debe estar entre 1 y 5.";
  }

  const summary = asTrimmed(raw.summary);
  if (summary.length < 20 || summary.length > 2000) {
    fieldErrors.summary = "Resume el proceso con entre 20 y 2000 caracteres.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Revisa los datos del informe de entrevista.", fieldErrors };
  }

  return {
    ok: true,
    value: {
      firmSlug,
      industrySlug: industrySlug as ValidIndustrySlug,
      roleLevel: roleLevel as DebriefRoleLevel,
      processYear,
      roundsCount,
      difficulty,
      summary,
    },
  };
}
