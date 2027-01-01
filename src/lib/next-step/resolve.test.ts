import { describe, expect, it } from "vitest";
import { ROUTES } from "@/components/ui/site-data";
import { INDUSTRIES } from "../../../content/catalog";
import { INDUSTRY_NAMES, MAX_ACTIONS, NEXT_STEP_PATTERNS, resolveNextSteps } from "./resolve";

const hrefs = (path: string) => resolveNextSteps(path).map((a) => a.href);

describe("resolveNextSteps", () => {
  it("shows nothing on pages without an entry", () => {
    for (const path of ["/", "/empezar", "/cuenta", "/entrar", "/legal/privacidad", "/nope"]) {
      expect(resolveNextSteps(path), path).toEqual([]);
    }
  });

  it("follows the Neon §4 table", () => {
    expect(hrefs("/preparacion/cv")).toEqual(["/preparacion/cv/revisar", "/encaje"]);
    expect(hrefs("/preparacion/cv/revisar")).toEqual(["/encaje", "/ofertas"]);
    expect(hrefs("/preparacion/preguntas")).toEqual([
      "/preparacion/practica-ia",
      "/preparacion/ejercicios",
    ]);
    expect(hrefs("/encaje")).toEqual(["/candidaturas", "/alertas"]);
    expect(hrefs("/ofertas")).toEqual(["/alertas", "/candidaturas"]);
    expect(hrefs("/alertas")).toEqual(["/encaje", "/calendario"]);
    expect(hrefs("/alertas")).not.toContain("/ofertas");
    expect(hrefs("/empresas")).toEqual(["/calendario", "/candidaturas"]);
    expect(hrefs("/empresas/deloitte")).toEqual([]);
    expect(hrefs("/comunidad/universidades/uam")).toEqual(["/comunidad/asociaciones", "/eventos"]);
  });

  it("resolves a chapter to the next chapter and the industry's exercise", () => {
    expect(hrefs("/industrias/consultoria/como-funciona")).toEqual([
      "/industrias/consultoria/subsectores",
      "/industrias/consultoria/ejercicio",
    ]);
    expect(hrefs("/industrias/big-law/sueldos")).toEqual([
      "/industrias/big-law/proceso",
      "/industrias/big-law/ejercicio",
    ]);
  });

  it("does not repeat the exercise when the next chapter is the exercise", () => {
    expect(hrefs("/industrias/data-science/proceso")).toEqual([
      "/industrias/data-science/ejercicio",
      "/ofertas",
    ]);
  });

  it("sends the exercise to rehearsal, and the last chapter to the exercise and offers", () => {
    expect(hrefs("/industrias/consultoria/ejercicio")).toEqual([
      "/preparacion/preguntas",
      "/preparacion/practica-ia",
    ]);
    expect(hrefs("/industrias/private-equity/personas")).toEqual([
      "/industrias/private-equity/ejercicio",
      "/ofertas",
    ]);
  });

  it("suppresses hubs and the exercises page where on-page grids already link next steps", () => {
    for (const path of ["/preparacion", "/preparacion/ejercicios", "/comunidad"]) {
      expect(resolveNextSteps(path), path).toEqual([]);
    }
    for (const industry of INDUSTRIES) {
      expect(resolveNextSteps(`/industrias/${industry.slug}`), industry.slug).toEqual([]);
    }
  });

  it("ignores unknown industries and chapters, so a 404 never shows the band", () => {
    expect(resolveNextSteps("/industrias/derecho")).toEqual([]);
    expect(resolveNextSteps("/industrias/derecho/proceso")).toEqual([]);
    expect(resolveNextSteps("/industrias/consultoria/caso-practico")).toEqual([]);
    expect(resolveNextSteps("/industrias/__proto__")).toEqual([]);
  });

  it("tolerates a trailing slash, a query and a hash", () => {
    expect(hrefs("/ofertas/")).toEqual(hrefs("/ofertas"));
    expect(hrefs("/ofertas?q=analista#top")).toEqual(hrefs("/ofertas"));
    expect(hrefs("/preparacion/guias/entrevistas-de-caso/")).toEqual([
      "/preparacion/ejercicios",
      "/preparacion/practica-ia",
    ]);
  });

  it("returns one or two well-formed actions for every mapped page", () => {
    const samples = NEXT_STEP_PATTERNS.map((p) =>
      p.replace("[slug]", "consultoria").replace("[seccion]", "proceso").replace("[guia]", "x"),
    );
    for (const path of samples) {
      const actions = resolveNextSteps(path);
      expect(actions.length, path).toBeGreaterThanOrEqual(1);
      expect(actions.length, path).toBeLessThanOrEqual(MAX_ACTIONS);
      for (const a of actions) {
        expect(a.href.startsWith("/"), `${path} → ${a.href}`).toBe(true);
        expect(a.href, `${path} must not link to itself`).not.toBe(path);
        expect(a.label.length).toBeGreaterThan(0);
        expect(a.text.length).toBeGreaterThan(0);
        // Identity v8: no em dashes or middle dots in UI text.
        expect(a.label + a.text).not.toMatch(/[—·]/);
      }
      expect(new Set(actions.map((a) => a.href)).size, path).toBe(actions.length);
    }
  });

  it("never recommends unlaunched community stubs", () => {
    const stubs = new Set<string>([ROUTES.communityQuestions, ROUTES.peerPractice]);
    const samples = NEXT_STEP_PATTERNS.map((p) =>
      p.replace("[slug]", "consultoria").replace("[seccion]", "proceso").replace("[guia]", "x"),
    );
    for (const industry of INDUSTRIES) {
      for (const s of industry.sections) {
        samples.push(`/industrias/${industry.slug}/${s.slug}`);
      }
    }
    for (const path of samples) {
      for (const a of resolveNextSteps(path)) {
        expect(stubs.has(a.href), `${path} must not recommend ${a.href}`).toBe(false);
      }
    }
  });

  it("covers every active directory, guide, and tool in the tree", () => {
    for (const path of [
      "/diagnostico",
      "/industrias",
      "/preparacion/practica-ia",
      "/recursos",
      "/eventos",
      "/calendario",
      "/candidaturas",
      "/alertas",
      "/comunidad/preguntas",
      "/comunidad/practica-en-pareja",
      "/comunidad/asociaciones",
      "/comunidad/universidades",
      "/contribuir",
    ]) {
      expect(resolveNextSteps(path).length, path).toBeGreaterThan(0);
    }
  });
});

describe("industry names", () => {
  it("match the catalog", () => {
    expect(Object.keys(INDUSTRY_NAMES).sort()).toEqual(INDUSTRIES.map((i) => i.slug).sort());
    for (const i of INDUSTRIES) expect(INDUSTRY_NAMES[i.slug]).toBe(i.title);
  });
});
