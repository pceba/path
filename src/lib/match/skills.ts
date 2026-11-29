/**
 * "Qué suele pedirse": per industry, a short curated list of skills (names from
 * `config/lexicon.yaml`) with the page that says so. The data is generated from
 * `config/skills.yaml` into `skills-data.ts` (see `skills-build.ts` and its test).
 */
import type { Industry } from "@/lib/generated/Industry";
import { SKILLS_DATA } from "./skills-data";

export type ExpectedLink =
  | { kind: "prep"; slug: string }
  | { kind: "page"; industry: string; page: string }
  | { kind: "resources"; industry: string };

export type ExpectedSkill = {
  /** Lexicon name ("SQL", "Valoración de empresas", "Inglés"). */
  name: string;
  kind: "skill" | "language";
  /** One line, Spanish: why it usually comes up. */
  why: string;
  /** Id in `SkillsData.sources`. */
  source: string;
  link: ExpectedLink;
  /** The lexicon name plus its aliases, as written in the lexicon (matching normalises them). */
  terms: string[];
};

export type SkillSource = { id: string; label: string; href?: string };

export type IndustrySkills = {
  /** `provisional`: the industry guide is not published yet; shown with that label. */
  status: "reviewed" | "provisional";
  /** ISO date the list was last checked against its pages. */
  reviewed: string;
  expected: ExpectedSkill[];
};

export type SkillsData = {
  sources: SkillSource[];
  industries: Record<Industry, IndustrySkills>;
};

export const SKILLS: SkillsData = SKILLS_DATA as SkillsData;

export function sourceById(id: string): SkillSource | undefined {
  return SKILLS.sources.find((s) => s.id === id);
}
