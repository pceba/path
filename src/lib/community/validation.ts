import { VALID_INDUSTRY_SLUGS, type ValidIndustrySlug } from "@/lib/admin/types";
import { isValidUuid, type ValidationResult } from "@/lib/admin/validation";
import {
  DEBRIEF_ROLE_LEVELS,
  PRACTICE_KINDS,
  REPORT_CATEGORIES,
  REPORT_TARGET_TYPES,
  type DebriefRoleLevel,
  type PracticeKind,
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

export interface ValidatedAnswerInput {
  body: string;
}

export function validateAnswerInput(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedAnswerInput> {
  const body = asTrimmed(raw.body);
  if (body.length < 15 || body.length > 4000) {
    return {
      ok: false,
      error: "La respuesta debe tener entre 15 y 4000 caracteres.",
      fieldErrors: { body: "La respuesta debe tener entre 15 y 4000 caracteres." },
    };
  }
  return { ok: true, value: { body } };
}

export interface ValidatedPracticeProfileInput {
  industrySlug: ValidIndustrySlug;
  practiceKind: PracticeKind;
  availabilitySlots: string[];
  bio: string;
  active: boolean;
}

export function validatePracticeProfileInput(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedPracticeProfileInput> {
  const fieldErrors: Record<string, string> = {};
  const industrySlug = asTrimmed(raw.industrySlug ?? raw.industry_slug);
  if (!VALID_INDUSTRY_SLUGS.includes(industrySlug as ValidIndustrySlug)) {
    fieldErrors.industrySlug = "Selecciona una industria válida.";
  }

  const practiceKind = asTrimmed(raw.practiceKind ?? raw.practice_kind);
  if (!PRACTICE_KINDS.includes(practiceKind as PracticeKind)) {
    fieldErrors.practiceKind = "Selecciona un tipo de práctica válido.";
  }

  const rawSlots = raw.availabilitySlots ?? raw.availability_slots ?? [];
  let availabilitySlots: string[] = [];
  if (!Array.isArray(rawSlots) || rawSlots.length > 14) {
    fieldErrors.availabilitySlots = "Indica como máximo 14 franjas horarias.";
  } else {
    availabilitySlots = [
      ...new Set(rawSlots.map((slot) => asTrimmed(slot)).filter((s) => s.length > 0)),
    ];
    if (availabilitySlots.some((s) => s.length > 40)) {
      fieldErrors.availabilitySlots = "Cada franja debe tener menos de 40 caracteres.";
    }
  }

  const bio = asTrimmed(raw.bio);
  if (bio.length > 400) {
    fieldErrors.bio = "La descripción no puede superar 400 caracteres.";
  }

  const active = raw.active === undefined ? true : Boolean(raw.active);

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Revisa tu perfil de práctica.", fieldErrors };
  }

  return {
    ok: true,
    value: {
      industrySlug: industrySlug as ValidIndustrySlug,
      practiceKind: practiceKind as PracticeKind,
      availabilitySlots,
      bio,
      active,
    },
  };
}

export interface ValidatedPracticeRequestInput {
  toUserId: string;
  message: string;
}

export function validatePracticeRequestInput(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedPracticeRequestInput> {
  const fieldErrors: Record<string, string> = {};
  const toUserId = asTrimmed(raw.toUserId ?? raw.to_user_id);
  if (!isValidUuid(toUserId)) {
    fieldErrors.toUserId = "Usuario de destino no válido.";
  }

  const message = asTrimmed(raw.message);
  if (message.length < 5 || message.length > 500) {
    fieldErrors.message = "Escribe un mensaje de entre 5 y 500 caracteres.";
  }

  if (Object.keys(fieldErrors).length > 0) {
    return { ok: false, error: "Revisa los datos de la solicitud.", fieldErrors };
  }

  return { ok: true, value: { toUserId, message } };
}

export const MODERATION_ACTIONS = [
  "hide",
  "remove",
  "restore",
  "dismiss",
  "restrict_user",
] as const;
export type ModerationActionKind = (typeof MODERATION_ACTIONS)[number];

export const MODERATION_REASON_CODES = [
  "spam",
  "harassment",
  "misinformation",
  "minor_safety",
  "illegal",
  "off_topic",
  "other",
] as const;
export type ModerationReasonCode = (typeof MODERATION_REASON_CODES)[number];

export interface ValidatedModerationDecision {
  reportId: string;
  targetType: ReportTargetType | "user";
  targetId: string;
  action: ModerationActionKind;
  reasonCode: ModerationReasonCode;
  statementOfReasons: string;
  reportStatus: "resolved" | "dismissed";
}

export function validateModerationDecision(
  raw: Record<string, unknown>,
): ValidationResult<ValidatedModerationDecision> {
  const reportId = asTrimmed(raw.reportId ?? raw.report_id);
  if (!isValidUuid(reportId)) {
    return { ok: false, error: "Identificador de aviso no válido." };
  }

  const targetType = asTrimmed(raw.targetType ?? raw.target_type);
  const validTargets: readonly string[] = [...REPORT_TARGET_TYPES, "user"];
  if (!validTargets.includes(targetType)) {
    return { ok: false, error: "Tipo de objetivo no válido." };
  }

  const targetId = asTrimmed(raw.targetId ?? raw.target_id);
  if (!isValidUuid(targetId)) {
    return { ok: false, error: "Identificador de objetivo no válido." };
  }

  const action = asTrimmed(raw.action);
  if (!MODERATION_ACTIONS.includes(action as ModerationActionKind)) {
    return { ok: false, error: "Acción de moderación no válida." };
  }

  const reasonCode = asTrimmed(raw.reasonCode ?? raw.reason_code);
  if (!MODERATION_REASON_CODES.includes(reasonCode as ModerationReasonCode)) {
    return { ok: false, error: "Código de motivo DSA no válido." };
  }

  const statementOfReasons = asTrimmed(raw.statementOfReasons ?? raw.statement_of_reasons);
  if (statementOfReasons.length < 10 || statementOfReasons.length > 1000) {
    return {
      ok: false,
      error: "La declaración de motivos DSA debe tener entre 10 y 1000 caracteres.",
    };
  }

  const reportStatus = action === "dismiss" ? "dismissed" : "resolved";

  return {
    ok: true,
    value: {
      reportId,
      targetType: targetType as ReportTargetType | "user",
      targetId,
      action: action as ModerationActionKind,
      reasonCode: reasonCode as ModerationReasonCode,
      statementOfReasons,
      reportStatus,
    },
  };
}
