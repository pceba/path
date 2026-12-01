import type { MetadataRoute } from "next";
import { INDUSTRIES, PREP_GUIDES, prepHref } from "../../content/catalog";
import { SITE } from "@/lib/site";

const BASE = SITE.url;

/** Public, indexable routes. Account pages, sign-in, `/dev` and the API are left out on purpose. */
const STATIC_ROUTES = [
  "/",
  "/industrias",
  "/empezar",
  "/preparacion",
  "/preparacion/cv",
  "/preparacion/cv/revisar",
  "/preparacion/ejercicios",
  "/preparacion/preguntas",
  "/preparacion/practica-ia",
  "/recursos",
  "/ofertas",
  "/encaje",
  "/eventos",
  "/calendario",
  "/candidaturas",
  "/diagnostico",
  "/comunidad",
  "/comunidad/preguntas",
  "/comunidad/practica-en-pareja",
  "/comunidad/asociaciones",
  "/comunidad/universidades",
  "/contribuir",
  "/legal/privacidad",
  "/legal/terminos",
  "/legal/cookies",
  "/legal/aviso-legal",
];

/** Content-driven: every industry hub and each of its sections/segments, plus written guides. */
export function paths(): string[] {
  const out = [...STATIC_ROUTES];
  for (const i of INDUSTRIES) {
    out.push(`/industrias/${i.slug}`);
    if (i.status === "live") {
      for (const p of [...i.sections, ...i.segments]) out.push(`/industrias/${i.slug}/${p.slug}`);
    }
  }
  // Every guide has a page (an outline until it has content); `cv-y-carta` is /preparacion/cv.
  for (const g of PREP_GUIDES) if (g.slug !== "cv-y-carta") out.push(prepHref(g.slug));
  return out;
}

export default function sitemap(): MetadataRoute.Sitemap {
  return paths().map((p) => ({ url: `${BASE}${p === "/" ? "" : p}` }));
}
