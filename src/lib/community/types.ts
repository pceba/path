import type { ValidIndustrySlug } from "@/lib/admin/types";

export const REPORT_TARGET_TYPES = ["question", "answer", "debrief", "practice_profile"] as const;
export type ReportTargetType = (typeof REPORT_TARGET_TYPES)[number];

export const REPORT_CATEGORIES = [
  "spam",
  "harassment",
  "misinformation",
  "minor_safety",
  "illegal",
  "other",
] as const;
export type ReportCategory = (typeof REPORT_CATEGORIES)[number];

export const DEBRIEF_ROLE_LEVELS = ["practicas", "graduado", "junior"] as const;
export type DebriefRoleLevel = (typeof DEBRIEF_ROLE_LEVELS)[number];

export const PRACTICE_KINDS = ["caso", "tecnica", "fit", "modelizacion"] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];

export interface PublishedDebriefSummary {
  firm_slug: string;
  industry_slug: ValidIndustrySlug;
  report_count: number;
  avg_rounds: number;
  avg_difficulty: number;
  latest_year: number;
}
