import { describe, expect, it } from "vitest";
import {
  getIndustry,
  getPage,
  industryHref,
  INDUSTRIES,
  neighbours,
  pageHref,
  pagesForPrep,
  PREP_GUIDES,
  prepHref,
  related,
  legacySection,
  SECTION_SLUGS,
} from "../../../content/catalog";

const consulting = getIndustry("consultoria")!;
const sections = consulting.sections;

describe("catalog data", () => {
  it("has industries with unique slugs, whatever their number", () => {
    expect(INDUSTRIES.length).toBeGreaterThan(0);
    expect(new Set(INDUSTRIES.map((i) => i.slug)).size).toBe(INDUSTRIES.length);
  });

  it("maps every industry to the engine's name (the site slug stays Spanish)", () => {
    expect(getIndustry("emprendimiento")?.rust).toBe("entrepreneurship");
    expect(getIndustry("consultoria")?.rust).toBe("consulting");
    expect(INDUSTRIES.every((i) => i.rust)).toBe(true);
  });

  it("gives every industry the ten chapters, in the same order", () => {
    for (const i of INDUSTRIES) {
      expect(i.sections.map((p) => p.slug)).toEqual([...SECTION_SLUGS]);
    }
  });
});

describe("getPage", () => {
  it("tells sections from segments", () => {
    expect(getPage(consulting, "proceso")?.kind).toBe("section");
    // An old slug resolves to the chapter that replaced it (the route redirects it with a 308).
    expect(getPage(consulting, "estrategia")?.page.slug).toBe("subsectores");
    expect(getPage(consulting, "estrategia")?.kind).toBe("section");
    expect(legacySection("consultoria", "estrategia")).toBe("subsectores");
    expect(legacySection("consultoria", "caso-practico")).toBe("ejercicio");
    expect(getPage(consulting, "no-existe")).toBeUndefined();
  });
});

describe("neighbours", () => {
  it("goes back to the hub from the first section", () => {
    const { prev, next } = neighbours(consulting, sections[0]!.slug);
    expect(prev?.href).toBe(industryHref("consultoria"));
    expect(next?.href).toBe(pageHref("consultoria", sections[1]!.slug));
  });

  it("walks the reading path in order", () => {
    const { prev, next } = neighbours(consulting, sections[2]!.slug);
    expect(prev?.href).toBe(pageHref("consultoria", sections[1]!.slug));
    expect(next?.href).toBe(pageHref("consultoria", sections[3]!.slug));
  });

  it("has no next link on the last section", () => {
    const last = sections[sections.length - 1]!;
    const { prev, next } = neighbours(consulting, last.slug);
    expect(next).toBeUndefined();
    expect(prev?.href).toBe(pageHref("consultoria", sections[sections.length - 2]!.slug));
  });

  it("sends a segment back to the hub and on to the first section", () => {
    const { prev, next } = neighbours(consulting, "estrategia");
    expect(prev?.href).toBe(industryHref("consultoria"));
    expect(next?.href).toBe(pageHref("consultoria", sections[0]!.slug));
  });

  it("walks the same ten chapters in an industry that is still an outline", () => {
    const outline = INDUSTRIES.find((i) => i.status === "preparing")!;
    const { prev, next } = neighbours(outline, outline.sections[0]!.slug);
    expect(prev?.href).toBe(industryHref(outline.slug));
    expect(next?.href).toBe(pageHref(outline.slug, outline.sections[1]!.slug));
  });
});

describe("related", () => {
  it("links the guides a page feeds, then the industries that share them", () => {
    const proceso = getPage(consulting, "proceso")!.page;
    const links = related(consulting, proceso);
    expect(links.length).toBeGreaterThan(0);
    expect(links.length).toBeLessThanOrEqual(5);
    expect(links[0]!.href).toBe(prepHref("entrevistas-de-caso"));
    expect(links.some((l) => l.href === industryHref("private-equity"))).toBe(true);
  });

  it("never links to its own industry hub", () => {
    for (const i of INDUSTRIES) {
      expect(related(i).map((l) => l.href)).not.toContain(industryHref(i.slug));
    }
  });

  it("has no duplicate links", () => {
    const links = related(consulting, getPage(consulting, "proceso")!.page);
    expect(new Set(links.map((l) => l.href)).size).toBe(links.length);
  });

  it("falls back to the industry's own guides when the page declares none", () => {
    const links = related(consulting, getPage(consulting, "el-trabajo")!.page);
    expect(links.length).toBeGreaterThan(0);
  });
});

describe("pagesForPrep", () => {
  it("lists the pages that feed a guide, with their industry", () => {
    const pages = pagesForPrep("entrevistas-de-caso");
    expect(pages.some((p) => p.href === pageHref("consultoria", "proceso"))).toBe(true);
    expect(pages.every((p) => p.industry.slug)).toBe(true);
  });

  it("is empty for a guide no page uses", () => {
    const used = new Set(
      INDUSTRIES.flatMap((i) => [...i.sections, ...i.segments]).flatMap((p) => p.prep ?? []),
    );
    const unused = PREP_GUIDES.find((g) => !used.has(g.slug));
    if (unused) expect(pagesForPrep(unused.slug)).toEqual([]);
  });
});
