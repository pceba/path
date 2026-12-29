export const ADMIN_ROLES = ["owner", "editor", "moderator", "support"] as const;
export type AdminRole = (typeof ADMIN_ROLES)[number];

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

export const FLAG_ENVIRONMENTS = ["development", "preview", "production"] as const;
export type FlagEnvironment = (typeof FLAG_ENVIRONMENTS)[number];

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
