import { describe, expect, it } from "vitest";
import { INDUSTRIES, SECTION_SLUGS } from "../../../content/catalog";
import { paths as sitemapPaths } from "@/app/sitemap";
import { INDEXED_INDUSTRIES, isIndexablePath } from "./indexing";

describe("SEO launch indexing scope", () => {
  it("lists only valid catalogue slugs in INDEXED_INDUSTRIES, starting with consultoria", () => {
    expect(INDEXED_INDUSTRIES).toEqual(["consultoria"]);
    const known = new Set(INDUSTRIES.map((i) => i.slug));
    for (const slug of INDEXED_INDUSTRIES) {
      expect(known).toContain(slug);
    }
  });

  it("allows non-industry public paths including the /industrias map root", () => {
    for (const p of [
      "/",
      "/industrias",
      "/industrias/",
      "/empezar",
      "/preparacion",
      "/preparacion/practica-ia",
      "/preparacion/cv/revisar",
      "/ofertas",
      "/contribuir",
      "/legal/privacidad",
      "/industrias-extra",
    ]) {
      expect(isIndexablePath(p), p).toBe(true);
    }
  });

  it("allows indexed industry hubs and chapters, even with trailing slash, query, or hash", () => {
    expect(isIndexablePath("/industrias/consultoria")).toBe(true);
    expect(isIndexablePath("/industrias/consultoria/")).toBe(true);
    expect(isIndexablePath("/industrias/consultoria/como-funciona")).toBe(true);
    expect(isIndexablePath("/industrias/consultoria/sueldos?ref=home#fuentes")).toBe(true);
    expect(isIndexablePath("industrias/consultoria/proceso")).toBe(true);
  });

  it("blocks every non-indexed industry hub and chapter, plus prefix lookalikes", () => {
    const indexed = new Set<string>(INDEXED_INDUSTRIES);
    const nonIndexed = INDUSTRIES.filter((i) => !indexed.has(i.slug));
    expect(nonIndexed.length).toBeGreaterThan(0);

    for (const industry of nonIndexed) {
      expect(isIndexablePath(`/industrias/${industry.slug}`), industry.slug).toBe(false);
      for (const section of SECTION_SLUGS) {
        expect(
          isIndexablePath(`/industrias/${industry.slug}/${section}`),
          `${industry.slug}/${section}`,
        ).toBe(false);
      }
    }

    expect(isIndexablePath("/industrias/consultoria-extra")).toBe(false);
    expect(isIndexablePath("/industrias/consultoria-extra/como-funciona")).toBe(false);
  });

  it("keeps non-indexed industry paths out of sitemap.paths()", () => {
    const routes = sitemapPaths();
    expect(routes).toContain("/");
    expect(routes).toContain("/industrias");
    expect(routes).toContain("/industrias/consultoria");
    expect(routes).toContain("/industrias/consultoria/como-funciona");
    expect(routes).not.toContain("/industrias/private-equity");
    expect(routes).not.toContain("/industrias/private-equity/como-funciona");
    expect(routes).not.toContain("/industrias/banca-de-inversion");
    expect(routes).not.toContain("/industrias/banca-de-inversion/proceso");
    expect(routes).not.toContain("/industrias/big-law");
    expect(routes).not.toContain("/comunidad/preguntas");
    expect(routes).not.toContain("/comunidad/practica-en-pareja");
    expect(routes).not.toContain("/comunidad/universidades");
    expect(routes).toContain("/comunidad");
    expect(routes).toContain("/comunidad/asociaciones");
    expect(routes).toContain("/comunidad/reto-path");
    for (const route of routes) {
      expect(isIndexablePath(route), route).toBe(true);
    }
  });
});
