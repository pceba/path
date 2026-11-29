/**
 * Which of the skills an industry "usually asks for" the person already lists. Pure and
 * deterministic: the same profile text and the same curated list always give the same answer.
 * Matching mirrors the Rust lexicon (`cw-lexicon::Entry::is_named`): a skill the person typed
 * counts when, once lower-cased and stripped of accents, it equals the name or an alias.
 */
import type { Industry } from "@/lib/generated/Industry";
import { SKILLS, type ExpectedSkill, type IndustrySkills } from "./skills";

/** Lower case, no accents, single spaces: "  Valoración  de empresas " -> "valoracion de empresas". */
export function normTerm(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/\s+/g, " ").trim();
}

export type GapItem = ExpectedSkill & {
  /** True when the profile already lists it. */
  have: boolean;
  /** What the person wrote that matched ("sql"), shown so the match is explainable. */
  matchedAs?: string;
};

export type IndustryGaps = {
  industry: Industry;
  status: IndustrySkills["status"];
  reviewed: string;
  /** Already in the profile, then the rest, each group in the list's own order. */
  have: GapItem[];
  missing: GapItem[];
};

export function skillGaps(
  profile: { skills: string[]; languages: string[] },
  industry: Industry,
  data: { industries: Record<Industry, IndustrySkills> } = SKILLS,
): IndustryGaps | null {
  const entry = data.industries[industry];
  if (!entry) return null;
  const have: GapItem[] = [];
  const missing: GapItem[] = [];
  for (const expected of entry.expected) {
    const typed = expected.kind === "language" ? profile.languages : profile.skills;
    const terms = new Set(expected.terms.map(normTerm));
    const match = typed.find((t) => terms.has(normTerm(t)));
    if (match !== undefined) have.push({ ...expected, have: true, matchedAs: match.trim() });
    else missing.push({ ...expected, have: false });
  }
  return { industry, status: entry.status, reviewed: entry.reviewed, have, missing };
}
