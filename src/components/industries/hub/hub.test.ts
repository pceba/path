import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  CHAPTER_GROUPS,
  getIndustry,
  getPage,
  INDUSTRIES,
  legacySection,
  legacySectionParams,
  neighbours,
  SECTION_SLUGS,
} from "../../../../content/catalog";
import { ROUTES } from "@/components/ui/site-data";
import { hubTools, withIndustry } from "./tools";

const dir = (slug: string) => path.join(process.cwd(), "content", "industrias", slug);

describe("the ten chapters", () => {
  it("are the same slugs, in the same order, in every industry", () => {
    expect(INDUSTRIES.length).toBeGreaterThan(0);
    for (const i of INDUSTRIES) {
      expect(
        i.sections.map((s) => s.slug),
        i.slug,
      ).toEqual([...SECTION_SLUGS]);
      expect(i.segments).toEqual([]);
    }
  });

  it("each have an MDX file and the industry has its meta", () => {
    for (const i of INDUSTRIES) {
      for (const s of i.sections) {
        expect(fs.existsSync(path.join(dir(i.slug), `${s.slug}.mdx`)), `${i.slug}/${s.slug}`).toBe(
          true,
        );
      }
      expect(fs.existsSync(path.join(dir(i.slug), "meta.ts")), i.slug).toBe(true);
    }
  });

  it("are outlines (no facts) exactly when they say so: no citations, and every preparing chapter", () => {
    for (const i of INDUSTRIES) {
      for (const s of i.sections) {
        const text = fs.readFileSync(path.join(dir(i.slug), `${s.slug}.mdx`), "utf8");
        const outline = /^export const outline = true;/m.test(text);
        if (outline) expect(text, `${i.slug}/${s.slug}`).not.toMatch(/<Cite|cites/);
        if (i.status === "preparing") expect(outline, `${i.slug}/${s.slug}`).toBe(true);
      }
    }
  });

  it("have a title and a summary, and the hub groups cover all of them once", () => {
    for (const i of INDUSTRIES) {
      for (const s of i.sections) {
        expect(s.title.length).toBeGreaterThan(0);
        expect(s.summary.length).toBeGreaterThan(0);
      }
    }
    const grouped = [...CHAPTER_GROUPS.guide, CHAPTER_GROUPS.exercise, ...CHAPTER_GROUPS.annex];
    expect(grouped.sort()).toEqual([...SECTION_SLUGS].sort());
  });

  it("never say Pronto or En preparación in their text", () => {
    const text = JSON.stringify(INDUSTRIES.map((i) => i.sections));
    expect(text).not.toMatch(/pronto|en preparaci[oó]n|pr[oó]ximamente/i);
  });
});

describe("old slugs", () => {
  it("point at the chapter that replaced them", () => {
    expect(legacySection("consultoria", "estrategia")).toBe("subsectores");
    expect(legacySection("consultoria", "caso-practico")).toBe("ejercicio");
    expect(legacySection("consultoria", "proceso")).toBeUndefined();
    expect(legacySection("big-law", "estrategia")).toBeUndefined();
  });

  it("are prerendered next to the real chapters, and never collide with them", () => {
    const params = legacySectionParams();
    expect(params).toContainEqual({ slug: "consultoria", seccion: "estrategia" });
    expect(params).toContainEqual({ slug: "consultoria", seccion: "caso-practico" });
    for (const p of params) expect(SECTION_SLUGS).not.toContain(p.seccion);
  });

  it("still resolve to a page label, and neighbours follow the new order", () => {
    const consulting = getIndustry("consultoria")!;
    expect(getPage(consulting, "caso-practico")?.page.slug).toBe("ejercicio");
    expect(getPage(consulting, "ejercicio")?.kind).toBe("section");
    expect(neighbours(consulting, "perfiles").prev?.href).toBe(
      "/industrias/consultoria/el-trabajo",
    );
  });
});

describe("hub tools", () => {
  it("filter every link for the industry", () => {
    const i = getIndustry("big-law")!;
    const links = hubTools(i).flatMap((g) => g.tools);
    expect(links.map((l) => l.label)).toEqual([
      "Encaje",
      "Ofertas",
      "Eventos",
      "Calendario",
      "CV y carta",
      "Banco de preguntas",
      "Práctica con IA",
      "Asociaciones",
      "Reto Path",
      "Contribuir",
    ]);
    for (const l of links) expect(l.href).toMatch(/\?industria=[a-z-]+$/);
    expect(links.find((l) => l.label === "Encaje")?.href).toBe("/encaje?industria=big-law");
  });

  it("never link to unlaunched community stubs and avoid em dashes or middle dots", () => {
    const stubs = new Set<string>([ROUTES.communityQuestions, ROUTES.peerPractice]);
    for (const i of INDUSTRIES) {
      const links = hubTools(i).flatMap((g) => g.tools);
      const community = hubTools(i).find((g) => g.id === "comunidad")?.tools ?? [];
      expect(
        community.map((l) => l.label),
        i.slug,
      ).toEqual(["Asociaciones", "Reto Path", "Contribuir"]);
      for (const l of links) {
        const pathname = l.href.split("?")[0] ?? "";
        expect(stubs.has(pathname), `${i.slug} -> ${l.href}`).toBe(false);
        expect(`${l.label} ${l.text}`, `${i.slug} -> ${l.label}`).not.toMatch(/[—·]/);
      }
    }
  });

  it("send Ofertas the engine's industry name, the only value it reads today", () => {
    const i = getIndustry("banca-de-inversion")!;
    const offers = hubTools(i)
      .flatMap((g) => g.tools)
      .find((l) => l.label === "Ofertas");
    expect(offers?.href).toBe("/ofertas?industria=investment-banking");
  });

  it("send Emprendimiento's Ofertas to its engine name, not the site slug", () => {
    const i = getIndustry("emprendimiento")!;
    const offers = hubTools(i)
      .flatMap((g) => g.tools)
      .find((l) => l.label === "Ofertas");
    expect(offers?.href).toBe("/ofertas?industria=entrepreneurship");
  });

  it("send Ofertas unfiltered when the engine has no rules for the industry", () => {
    const noEngine = { ...getIndustry("emprendimiento")! };
    delete noEngine.rust;
    const offers = hubTools(noEngine)
      .flatMap((g) => g.tools)
      .find((l) => l.label === "Ofertas");
    expect(offers?.href).toBe("/ofertas");
  });

  it("encode the value", () => {
    expect(withIndustry("/x", "a b")).toBe("/x?industria=a+b");
  });
});
