import type { Industry } from "@/lib/generated/Industry";

/** Stages in board order. The slug is what both localStorage and the DB store. */
export const STAGES = [
  { slug: "interes", label: "Me interesa" },
  { slug: "enviada", label: "Enviada" },
  { slug: "pruebas", label: "Pruebas" },
  { slug: "entrevista", label: "Entrevista" },
  { slug: "oferta", label: "Oferta" },
  { slug: "descartada", label: "Descartada" },
] as const;

export type Stage = (typeof STAGES)[number]["slug"];
export const STAGE_SLUGS: readonly Stage[] = STAGES.map((s) => s.slug);
export const STAGE_LABELS = Object.fromEntries(STAGES.map((s) => [s.slug, s.label])) as Record<
  Stage,
  string
>;

/** The engine's industries (mirrors `Industry`; the DB check uses the same list). */
export const INDUSTRY_SLUGS: readonly Industry[] = [
  "consulting",
  "ai",
  "data-science",
  "private-equity",
  "investment-banking",
  "big-law",
  "entrepreneurship",
];

/** Same limits as the `applications` check constraints. */
export const LIMITS = {
  firm: 120,
  role: 120,
  nextStep: 80,
  checklistItems: 15,
  checklistText: 80,
  checklistId: 64,
  url: 500,
  notes: 2000,
  contactName: 120,
  contactRole: 80,
  contactUrlOrEmail: 254,
} as const;

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
  due_on: string | null; // YYYY-MM-DD
}

/** Maximum number of applications accepted in a single batch import. */
export const MAX_IMPORT = 200;

/** What the user types / what is stored, minus bookkeeping. Empty optionals are `null`. */
export interface ApplicationDraft {
  firm: string;
  industry: Industry | null;
  role: string | null;
  stage: Stage;
  applied_on: string | null; // YYYY-MM-DD
  next_step: string | null;
  next_step_on: string | null; // YYYY-MM-DD
  checklist: ChecklistItem[];
  url: string | null;
  notes: string | null;
  contact_name: string | null;
  contact_role: string | null;
  contact_url_or_email: string | null;
}

export interface Application extends ApplicationDraft {
  id: string;
  created_at: string;
  updated_at: string;
}

export const EMPTY_DRAFT: ApplicationDraft = {
  firm: "",
  industry: null,
  role: null,
  stage: "interes",
  applied_on: null,
  next_step: null,
  next_step_on: null,
  checklist: [],
  url: null,
  notes: null,
  contact_name: null,
  contact_role: null,
  contact_url_or_email: null,
};
