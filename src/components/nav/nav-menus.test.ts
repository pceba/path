import { describe, expect, it } from "vitest";
import { INDUSTRIES } from "../../../content/catalog";
import { currentLink, inPillar, linksOf, resolvePillars } from "./nav-menus";

const pillars = resolvePillars();
const byId = (id: string) => pillars.find((p) => p.id === id)!;

describe("resolvePillars", () => {
  it("puts every industry from the catalog in the Industrias menu", () => {
    const industrias = byId("industrias");
    expect(industrias.items).toHaveLength(INDUSTRIES.length);
    expect(industrias.items.every((i) => i.href.startsWith("/industrias/"))).toBe(true);
    expect(linksOf(industrias).map((l) => l.href)).toEqual([
      "/industrias",
      ...industrias.items.map((i) => i.href),
      "/diagnostico",
    ]);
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
      "/comunidad/preguntas",
      "/comunidad/practica-en-pareja",
      "/comunidad/asociaciones",
      "/comunidad/universidades",
      "/contribuir",
    ]) {
      expect(hrefs.has(href), href).toBe(true);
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
