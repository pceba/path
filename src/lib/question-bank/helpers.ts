import type { IndustrySlug } from "../../../content/catalog-meta";
import type { ModeId } from "../practice/mode-meta";

export type QuestionType = "caso" | "tecnica" | "comportamiento";

export const QUESTION_TYPES: readonly { id: QuestionType; label: string; plural: string }[] = [
  { id: "caso", label: "Caso", plural: "Casos" },
  { id: "tecnica", label: "Técnica", plural: "Técnicas" },
  { id: "comportamiento", label: "Comportamiento", plural: "Comportamiento" },
];

/** Serializable question shape passed from the server page to client components (no test-only `origin`). */
export type ClientBankQuestion = {
  /** Stable, URL-safe id (also the anchor of the question on the page). */
  id: string;
  type: QuestionType;
  /** The practice exercise that asks it; its rubric is the question's rubric. */
  mode: ModeId;
  /** Short label of what the question is about. */
  topic: string;
  /** The question as the interviewer would ask it. */
  text: string;
  /**
   * Industries whose process includes this kind of question. An empty list means any industry
   * (behavioural questions): it shows under every industry filter.
   */
  industries: readonly IndustrySlug[];
  /** The case and its numbers are invented (every `caso`, and techniques with figures). */
  fictional: boolean;
};

export type BankFilter = {
  industry?: IndustrySlug;
  type?: QuestionType;
  /** Free text, matched against the topic and the question (accent and case insensitive). */
  text?: string;
};

/** Lower case without accents, so «tecnica» finds «técnica». */
export function fold(s: string): string {
  return s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** The questions that match every given filter. A question for any industry matches every industry. */
export function filterQuestions<T extends ClientBankQuestion>(
  filter: BankFilter,
  questions: readonly T[],
): T[] {
  const needle = filter.text ? fold(filter.text.trim()) : "";
  return questions.filter((q) => {
    if (filter.type && q.type !== filter.type) return false;
    if (filter.industry && q.industries.length > 0 && !q.industries.includes(filter.industry)) {
      return false;
    }
    if (needle && !fold(`${q.topic} ${q.text}`).includes(needle)) return false;
    return true;
  });
}

/** How many questions each type has under an industry filter (for the chip counts). */
export function countByType(
  industry: IndustrySlug | undefined,
  questions: readonly ClientBankQuestion[],
): Record<QuestionType, number> {
  const out: Record<QuestionType, number> = { caso: 0, tecnica: 0, comportamiento: 0 };
  for (const q of filterQuestions({ industry }, questions)) out[q.type] += 1;
  return out;
}

/** True when `industry` has at least one question of its own (not just the any-industry ones). */
export function hasOwnQuestions(
  industry: IndustrySlug,
  questions: readonly ClientBankQuestion[],
): boolean {
  return questions.some((q) => q.industries.includes(industry));
}

const TYPE_IDS = new Set<string>(QUESTION_TYPES.map((t) => t.id));
export function parseType(value: string | undefined): QuestionType | undefined {
  return value && TYPE_IDS.has(value) ? (value as QuestionType) : undefined;
}

/** Where «Practicar con IA» goes, pre-selecting both the mode and the exact question. */
export function practiceHref(q: Pick<ClientBankQuestion, "mode" | "id">): string {
  return `/preparacion/practica-ia?${new URLSearchParams({ modo: q.mode, pregunta: q.id })}`;
}

/** Builds a bank URL from the active filters, leaving empty ones out. */
export function bankHref(
  base: string,
  f: { industria?: string; tipo?: string; q?: string },
): string {
  const p = new URLSearchParams();
  if (f.industria) p.set("industria", f.industria);
  if (f.tipo) p.set("tipo", f.tipo);
  if (f.q) p.set("q", f.q);
  const qs = p.toString();
  return qs ? `${base}?${qs}` : base;
}
