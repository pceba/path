import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../../../content/catalog";
import { INDUSTRY_META } from "../../../content/catalog-meta";
import { currentLink, inPillar, linksOf, resolvePillars } from "./nav-menus";

const pillars = resolvePillars();
const byId = (id: string) => pillars.find((p) => p.id === id)!;

describe("resolvePillars", () => {
  it("puts every industry from the catalog in the Industrias menu", () => {
    const industrias = byId("industrias");
    expect(linksOf(industrias).map((l) => l.href)).toEqual([
      "/industrias",
      ...INDUSTRIES.map((i) => `/industrias/${i.slug}`),
      "/diagnostico",
    ]);
  });

  it("never sends two links of a menu to the same page", () => {
    for (const p of pillars) {
      const hrefs = linksOf(p).map((l) => l.href);
      expect(new Set(hrefs).size, p.label).toBe(hrefs.length);
    }
  });

  it("reaches every route of the tree from a pillar", () => {
    const hrefs = new Set(pillars.flatMap((p) => linksOf(p).map((l) => l.href)));
    for (const href of [
      "/industrias",
      "/diagnostico",
      "/preparacion",
      "/preparacion/cv",
      "/preparacion/ejercicios",
      "/preparacion/preguntas",
      "/preparacion/practica-ia",
      "/recursos",
      "/ofertas",
      "/encaje",
      "/eventos",
      "/calendario",
      "/candidaturas",
      "/alertas",
      "/comunidad",
      "/comunidad/asociaciones",
      "/comunidad/reto-path",
      "/contribuir",
    ]) {
      expect(hrefs.has(href), href).toBe(true);
    }
    for (const stub of [
      "/comunidad/preguntas",
      "/comunidad/practica-en-pareja",
      "/comunidad/universidades",
      "/cuenta/practica",
    ]) {
      expect(hrefs.has(stub), stub).toBe(false);
    }
  });
});

describe("currentLink and inPillar", () => {
  it("marks the map only on its own page, and an industry on all of its chapters", () => {
    const industrias = byId("industrias");
    expect(currentLink(industrias, "/industrias")?.label).toBe("Mapa de las industrias");
    expect(currentLink(industrias, "/industrias/consultoria/proceso")?.href).toBe(
      "/industrias/consultoria",
    );
  });

  it("knows which pillar a page belongs to", () => {
    expect(inPillar(byId("oportunidades"), "/candidaturas")).toBe(true);
    expect(inPillar(byId("preparacion"), "/preparacion/cv/revisar")).toBe(true);
    expect(inPillar(byId("comunidad"), "/contribuir")).toBe(true);
    expect(inPillar(byId("comunidad"), "/ofertas")).toBe(false);
  });
});

describe("catalog metadata split", () => {
  it("keeps INDUSTRY_META aligned with INDUSTRIES in slug, order, and title", () => {
    expect(INDUSTRY_META.map(({ slug, title }) => ({ slug, title }))).toEqual(
      INDUSTRIES.map(({ slug, title }) => ({ slug, title })),
    );
  });

  it("does not import content/catalog from nav-menus.ts", () => {
    const source = readFileSync(new URL("./nav-menus.ts", import.meta.url), "utf8");
    expect(source).toMatch(/from\s+["'][^"']*content\/catalog-meta["']/);
    expect(source).not.toMatch(/from\s+["'][^"']*content\/catalog(?:\.ts)?["']/);
    expect(source).not.toMatch(/import\s*\(\s*["'][^"']*content\/catalog(?:\.ts)?["']\s*\)/);
  });
});
