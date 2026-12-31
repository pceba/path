export type AdminRole = "owner" | "editor" | "moderator" | "support";
export type AuditRole = AdminRole | "service";

export const ADMIN_ROLE_LABELS: Record<AuditRole, string> = {
  owner: "Propietario",
  editor: "Editor",
  moderator: "Moderador",
  support: "Soporte",
  service: "Sistema",
};

export const SUBMISSION_KINDS = [
  "asociacion",
  "evento",
  "correccion",
  "empresa",
  "patrocinio",
] as const;
export type SubmissionKind = (typeof SUBMISSION_KINDS)[number];

export const SUBMISSION_KIND_LABELS: Record<SubmissionKind, string> = {
  asociacion: "Asociación universitaria",
  evento: "Evento o convocatoria",
  correccion: "Corrección de dato",
  empresa: "Perfil de empresa",
  patrocinio: "Consulta de patrocinio",
};

export const SUBMISSION_STATUSES = ["pending", "approved", "rejected", "archived"] as const;
export type SubmissionStatus = (typeof SUBMISSION_STATUSES)[number];

export const SUBMISSION_STATUS_LABELS: Record<SubmissionStatus, string> = {
  pending: "Pendiente",
  approved: "Aprobada",
  rejected: "Rechazada",
  archived: "Archivada",
};

export const VALID_INDUSTRY_SLUGS = [
  "consultoria",
  "banca-de-inversion",
  "big-law",
  "private-equity",
  "data-science",
  "inteligencia-artificial",
  "emprendimiento",
] as const;
export type ValidIndustrySlug = (typeof VALID_INDUSTRY_SLUGS)[number];

export const INDUSTRY_LABELS: Record<ValidIndustrySlug, string> = {
  consultoria: "Consultoría",
  "banca-de-inversion": "Banca de inversión",
  "big-law": "Big Law",
  "private-equity": "Private Equity",
  "data-science": "Data Science",
  "inteligencia-artificial": "Inteligencia Artificial",
  emprendimiento: "Emprendimiento",
};

export const FLAG_ENVIRONMENTS = ["development", "preview", "production"] as const;
export type FlagEnvironment = (typeof FLAG_ENVIRONMENTS)[number];

export const FLAG_ENVIRONMENT_LABELS: Record<FlagEnvironment, string> = {
  development: "Desarrollo",
  preview: "Vista previa",
  production: "Producción",
};

export const REPORT_TARGET_TYPE_LABELS: Record<
  CommunityReportRecord["target_type"] | "user",
  string
> = {
  question: "Pregunta",
  answer: "Respuesta",
  debrief: "Experiencia de entrevista",
  practice_profile: "Perfil de práctica",
  user: "Usuario",
};

export const REPORT_CATEGORY_LABELS: Record<
  CommunityReportRecord["category"] | "off_topic",
  string
> = {
  spam: "Publicidad no deseada",
  harassment: "Acoso",
  misinformation: "Desinformación",
  minor_safety: "Seguridad de menores",
  illegal: "Contenido ilegal",
  off_topic: "Fuera de tema",
  other: "Otro motivo",
};

export const REPORT_STATUS_LABELS: Record<CommunityReportRecord["status"], string> = {
  open: "Abierto",
  resolved: "Resuelto",
  dismissed: "Descartado",
};

export const MODERATION_ACTION_LABELS: Record<
  "hide" | "remove" | "restore" | "dismiss" | "restrict_user",
  string
> = {
  hide: "Ocultar contenido",
  remove: "Eliminar contenido",
  restore: "Restaurar contenido",
  dismiss: "Descartar aviso",
  restrict_user: "Restringir usuario",
};

export const AUDIT_TARGET_TABLE_LABELS: Record<string, string> = {
  submissions: "Envío",
  feature_flags: "Indicador de funcionalidad",
  moderation_actions: "Moderación DSA",
  community_reports: "Aviso de comunidad",
  community_questions: "Pregunta de comunidad",
  community_answers: "Respuesta de comunidad",
  interview_debriefs: "Experiencia de entrevista",
  practice_profiles: "Perfil de práctica",
  sponsorships: "Patrocinio",
  admin_roles: "Rol de administración",
};

export const AUDIT_ACTION_LABELS: Record<string, string> = {
  "submission.pending": "Envío marcado como pendiente",
  "submission.approved": "Envío aprobado",
  "submission.rejected": "Envío rechazado",
  "submission.archived": "Envío archivado",
  "flag.create": "Indicador creado",
  "flag.update": "Indicador actualizado",
  "moderation.hide": "Contenido ocultado",
  "moderation.remove": "Contenido eliminado",
  "moderation.restore": "Contenido restaurado",
  "moderation.dismiss": "Aviso descartado",
  "moderation.restrict_user": "Usuario restringido",
};

function formatFallbackLabel(value: string): string {
  const normalized = value.trim().replace(/[._-]+/g, " ");
  if (!normalized) return "-";
  return normalized.charAt(0).toUpperCase() + normalized.slice(1);
}

function lookupLabel(map: Record<string, string>, value: string): string {
  return Object.prototype.hasOwnProperty.call(map, value)
    ? map[value]!
    : formatFallbackLabel(value);
}

export function formatAdminRole(role: string): string {
  return lookupLabel(ADMIN_ROLE_LABELS, role);
}

export function formatIndustrySlug(slug: string): string {
  return lookupLabel(INDUSTRY_LABELS, slug);
}

export function formatFlagEnvironment(env: string): string {
  return lookupLabel(FLAG_ENVIRONMENT_LABELS, env);
}

export function formatReportTargetType(targetType: string): string {
  return lookupLabel(REPORT_TARGET_TYPE_LABELS, targetType);
}

export function formatReportCategory(category: string): string {
  return lookupLabel(REPORT_CATEGORY_LABELS, category);
}

export function formatReportStatus(status: string): string {
  return lookupLabel(REPORT_STATUS_LABELS, status);
}

export function formatModerationAction(action: string): string {
  return lookupLabel(MODERATION_ACTION_LABELS, action);
}

export function formatAuditTargetTable(table: string): string {
  return lookupLabel(AUDIT_TARGET_TABLE_LABELS, table);
}

export function formatAuditAction(action: string): string {
  return lookupLabel(AUDIT_ACTION_LABELS, action);
}

export interface SubmissionRecord {
  id: string;
  kind: SubmissionKind;
  title: string;
  organization: string | null;
  industry_slug: ValidIndustrySlug | null;
  url: string | null;
  details: string;
  contact_email: string | null;
  status: SubmissionStatus;
  review_note: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface FeatureFlagRecord {
  key: string;
  enabled: boolean;
  environments: FlagEnvironment[];
  note: string;
  updated_by: string | null;
  updated_at: string;
}

export interface AuditLogRecord {
  id: number;
  at: string;
  actor_id: string | null;
  role: AdminRole | "service";
  action: string;
  target_table: string;
  target_id: string;
  reason: string | null;
  before: Record<string, unknown> | null;
  after: Record<string, unknown> | null;
}

export interface AdminMetricRow {
  day: string;
  key: string;
  count: number;
}

export interface CommunityReportRecord {
  id: string;
  target_type: "question" | "answer" | "debrief" | "practice_profile";
  target_id: string;
  category: "spam" | "harassment" | "misinformation" | "minor_safety" | "illegal" | "other";
  details: string;
  status: "open" | "resolved" | "dismissed";
  created_at: string;
}

export interface ModerationActionRecord {
  id: number;
  report_id: string | null;
  target_type: string;
  target_id: string;
  action: string;
  reason_code: string;
  statement_of_reasons: string;
  created_at: string;
}

export interface SponsorshipSummaryRecord {
  id: string;
  sponsor: string;
  title: string;
  kind: "programa" | "evento" | "reto" | "newsletter";
  industry_slugs: string[];
  disclosure_label: string;
  active: boolean;
  starts_at: string;
  expires_at: string;
}
