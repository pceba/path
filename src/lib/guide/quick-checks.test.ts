import { describe, expect, it } from "vitest";
import { INDUSTRIES, SECTION_SLUGS } from "../../../content/catalog";
import { getQuickChecksForChapter, QUICK_CHECKS } from "./quick-checks";

const TARGET_CHAPTERS = ["como-funciona", "subsectores", "sueldos", "proceso"] as const;

describe("QUICK_CHECKS catalog", () => {
  it("contains exactly 28 verified checks with unique IDs", () => {
    expect(QUICK_CHECKS).toHaveLength(28);
    const ids = QUICK_CHECKS.map((item) => item.id);
    expect(new Set(ids).size).toBe(QUICK_CHECKS.length);
  });

  it("uses valid industry and chapter slugs matching content/catalog.ts", () => {
    const validIndustries = new Set<string>(INDUSTRIES.map((industry) => industry.slug));
    const validSections = new Set<string>(SECTION_SLUGS);

    for (const item of QUICK_CHECKS) {
      expect(validIndustries.has(item.industrySlug), item.id).toBe(true);
      expect(validSections.has(item.chapterSlug), item.id).toBe(true);
      expect(item.prompt.trim().length, item.id).toBeGreaterThan(20);
      expect(item.answer.trim().length, item.id).toBeGreaterThan(20);
    }
  });

  it("covers all 7 industries with 4 checks each across como-funciona, subsectores, sueldos and proceso", () => {
    expect(INDUSTRIES).toHaveLength(7);

    for (const industry of INDUSTRIES) {
      const industryChecks = QUICK_CHECKS.filter((item) => item.industrySlug === industry.slug);
      expect(industryChecks, industry.slug).toHaveLength(4);

      for (const chapterSlug of TARGET_CHAPTERS) {
        const chapterChecks = getQuickChecksForChapter(industry.slug, chapterSlug);
        expect(chapterChecks, `${industry.slug}/${chapterSlug}`).toHaveLength(1);
      }
    }
  });

  it("returns an empty array for chapters without checks or unknown slugs", () => {
    expect(getQuickChecksForChapter("consultoria", "recursos")).toEqual([]);
    expect(getQuickChecksForChapter("desconocida", "como-funciona")).toEqual([]);
  });
});
