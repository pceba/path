import type { Source } from "@/components/ui/Sources";

/**
 * Loads industry metadata only (kept separate from `content.ts` so hub pages
 * never trace dynamic MDX chapter imports and their embedded client simulators).
 */
type IndustryMeta = {
  /** All `null` while every chapter is an outline with nothing to cite. */
  meta: { reviewer: string | null; reviewed_at: string | null; next_review: string | null };
  sources: Source[];
};

export async function loadMeta(industry: string): Promise<IndustryMeta> {
  return import(`../../../../../content/industrias/${industry}/meta.ts`);
}
