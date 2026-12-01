import type { Source } from "@/components/ui";

/**
 * Front matter for the chapters of this industry (AGENTS.md rule 8). Every chapter is still an
 * outline with no facts, so there is no reviewer, no review date and no source. Fill these in with
 * the first chapter that states a fact.
 */
export const meta = {
  reviewer: null,
  reviewed_at: null,
  next_review: null,
} as const;

/** Numbered sources: `<Cite n={1} />` points at sources[0], and so on. */
export const sources: Source[] = [];
