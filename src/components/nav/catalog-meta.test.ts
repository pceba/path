import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  INDUSTRIES,
  pageHref as catalogPageHref,
  SECTION_SLUGS as CATALOG_SECTION_SLUGS,
  SECTION_TITLES as CATALOG_SECTION_TITLES,
} from "../../../content/catalog";
import {
  getIndustryMeta,
  INDUSTRY_META,
  pageHref,
  resolveIndustryMeta,
  SECTION_SLUGS,
  SECTION_TITLES,
} from "../../../content/catalog-meta";

const CATALOG_IMPORT_RE = /from\s+["'][^"']*content\/catalog(?:\.ts)?["']/;
const CATALOG_DYNAMIC_IMPORT_RE = /import\s*\(\s*["'][^"']*content\/catalog(?:\.ts)?["']\s*\)/;

const CLIENT_FILES_USING_CATALOG_META = [
  "../guide/MobileGuideBar.tsx",
  "../compare/CompareButton.tsx",
  "../compare/CompareView.tsx",
  "../compare/LazyCompareView.tsx",
  "../study/StudyCockpit.tsx",
  "../../lib/study/planner.ts",
  "../../lib/study/aggregate.ts",
  "../../lib/study/backup.ts",
  "../calendar/CalendarView.tsx",
  "../../lib/calendar/tracker.ts",
  "../quiz/Quiz.tsx",
  "../../lib/newsletter/validation.ts",
] as const;

describe("content/catalog-meta parity", () => {
  it("matches INDUSTRIES on slug, title, short, rust, and status in order", () => {
    expect(
      INDUSTRY_META.map(({ slug, title, short, rust, status }) => ({
        slug,
        title,
        short,
        rust,
        status,
      })),
    ).toEqual(
      INDUSTRIES.map(({ slug, title, short, rust, status }) => ({
        slug,
        title,
        short,
        rust,
        status,
      })),
    );
  });

  it("resolves every industry via getIndustryMeta and returns undefined for unknown slugs", () => {
    for (const industry of INDUSTRIES) {
      const meta = getIndustryMeta(industry.slug);
      expect(meta).toBeDefined();
      expect({
        slug: meta?.slug,
        title: meta?.title,
        short: meta?.short,
        rust: meta?.rust,
        status: meta?.status,
      }).toEqual({
        slug: industry.slug,
        title: industry.title,
        short: industry.short,
        rust: industry.rust,
        status: industry.status,
      });
    }
    expect(getIndustryMeta("no-existe")).toBeUndefined();
  });

  it("resolves both Spanish site slugs and Rust engine identifiers via resolveIndustryMeta", () => {
    for (const industry of INDUSTRY_META) {
      expect(resolveIndustryMeta(industry.slug)).toEqual(industry);
      if (industry.rust) {
        expect(resolveIndustryMeta(industry.rust)).toEqual(industry);
      }
    }
    expect(resolveIndustryMeta("  CONSULTORIA ")).toEqual(getIndustryMeta("consultoria"));
    expect(resolveIndustryMeta("Investment-Banking")).toEqual(
      getIndustryMeta("banca-de-inversion"),
    );
    expect(resolveIndustryMeta(["ai", "consulting"])).toEqual(
      getIndustryMeta("inteligencia-artificial"),
    );
    expect(resolveIndustryMeta(undefined)).toBeUndefined();
    expect(resolveIndustryMeta("")).toBeUndefined();
    expect(resolveIndustryMeta("   ")).toBeUndefined();
    expect(resolveIndustryMeta([])).toBeUndefined();
    expect(resolveIndustryMeta("invalid-slug")).toBeUndefined();
    expect(resolveIndustryMeta("other")).toBeUndefined();
  });

  it("keeps section slugs, section titles, and pageHref re-exported from one source", () => {
    expect(SECTION_SLUGS).toBe(CATALOG_SECTION_SLUGS);
    expect(SECTION_TITLES).toBe(CATALOG_SECTION_TITLES);
    expect(pageHref).toBe(catalogPageHref);
    for (const industry of INDUSTRIES) {
      expect(industry.sections.map((s) => s.slug)).toEqual([...SECTION_SLUGS]);
      expect(industry.sections.map((s) => s.title)).toEqual(
        SECTION_SLUGS.map((slug) => SECTION_TITLES[slug]),
      );
    }
  });
});

describe("client bundle import boundaries", () => {
  for (const relPath of CLIENT_FILES_USING_CATALOG_META) {
    it(`forbids direct content/catalog imports in ${relPath}`, () => {
      const source = readFileSync(new URL(relPath, import.meta.url), "utf8");
      expect(source).toMatch(/from\s+["'][^"']*content\/catalog-meta["']/);
      expect(source).not.toMatch(CATALOG_IMPORT_RE);
      expect(source).not.toMatch(CATALOG_DYNAMIC_IMPORT_RE);
    });
  }

  it("keeps SkillGaps.tsx off server-only match/links.ts", () => {
    const source = readFileSync(new URL("../match/SkillGaps.tsx", import.meta.url), "utf8");
    expect(source).toMatch(/from\s+["']@\/lib\/match\/gap-links["']/);
    expect(source).not.toMatch(/from\s+["']@\/lib\/match\/links["']/);
    expect(source).not.toMatch(CATALOG_IMPORT_RE);
  });

  it("keeps CompareButton.tsx from statically importing CompareView", () => {
    const source = readFileSync(new URL("../compare/CompareButton.tsx", import.meta.url), "utf8");
    expect(source).not.toMatch(/import\s+[^;]*from\s+["']\.\/CompareView["']/);
    expect(source).toMatch(/import\s*\(\s*["']\.\/CompareView["']\s*\)/);
  });

  it("keeps StudyCockpit.tsx from statically importing next/image, INDUSTRY_NOTES, or backup helpers", () => {
    const source = readFileSync(new URL("../study/StudyCockpit.tsx", import.meta.url), "utf8");
    expect(source).not.toMatch(/from\s+["']next\/image["']/);
    expect(source).not.toMatch(/INDUSTRY_NOTES/);
    expect(source).not.toMatch(/from\s+["']@\/components\/home\/industries\/notes["']/);
    expect(source).not.toMatch(/import\s+(?!type\b)[^;]*from\s+["']@\/lib\/study\/backup["']/);
    expect(source).toMatch(/import\s*\(\s*["']@\/lib\/study\/backup["']\s*\)/);
  });
});
