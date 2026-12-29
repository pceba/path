import { INDUSTRIES, PREP_GUIDES } from "../../../content/catalog";

/** Matches the database validation rule on `public.bump_metric(p_key text)`. */
export const SAFE_METRIC_KEY_RE = /^(page|tool|campaign):[a-z0-9/_-]{1,80}$/;

const INDUSTRY_PAGES = new Map<string, Set<string>>(
  INDUSTRIES.map((industry) => [
    industry.slug,
    new Set<string>([
      ...industry.sections.map((section) => section.slug),
      ...industry.segments.map((segment) => segment.slug),
    ]),
  ]),
);

const PREP_GUIDE_SLUGS = new Set<string>(PREP_GUIDES.map((guide) => guide.slug));

const STATIC_PAGE_PATHS = new Set<string>([
  "/",
  "/empezar",
  "/industrias",
  "/preparacion",
  "/ofertas",
  "/eventos",
  "/semanal",
  "/calendario",
  "/recursos",
  "/contribuir",
  "/empresas",
  "/para-empresas",
  "/consejo-editorial",
  "/comunidad",
  "/comunidad/asociaciones",
  "/comunidad/universidades",
  "/comunidad/preguntas",
  "/comunidad/practica-en-pareja",
]);

const TOOL_KEYS: Readonly<Record<string, string>> = {
  "/diagnostico": "tool:diagnostico",
  "/encaje": "tool:encaje",
  "/preparacion/practica-ia": "tool:practica-ia",
  "/preparacion/cv/revisar": "tool:revisar-cv",
  "/preparacion/cv": "tool:cv",
  "/preparacion/preguntas": "tool:preguntas",
  "/preparacion/ejercicios": "tool:ejercicios",
  "/candidaturas": "tool:candidaturas",
  "/alertas": "tool:alertas",
};

function checkedKey(key: string): string | null {
  return SAFE_METRIC_KEY_RE.test(key) ? key : null;
}

/**
 * Maps a request pathname to an aggregate route-group metric key, or `null` when the route must
 * not be counted (accounts, auth, APIs, legal pages, unknown paths, static assets).
 */
export function metricKeyForPath(pathname: string): string | null {
  const withoutQuery = pathname.split(/[?#]/, 1)[0] ?? "";
  if (!withoutQuery.startsWith("/")) return null;

  const clean = withoutQuery === "/" ? "/" : withoutQuery.replace(/\/+$/, "");
  if (clean === "") return null;

  if (clean !== "/" && /\/[^/]*\.[^/]+$/.test(clean)) return null;

  if (Object.hasOwn(TOOL_KEYS, clean)) {
    const toolKey = TOOL_KEYS[clean];
    return toolKey ? checkedKey(toolKey) : null;
  }

  if (STATIC_PAGE_PATHS.has(clean)) {
    return checkedKey(`page:${clean}`);
  }

  const parts = clean.slice(1).split("/");

  const industryPages = parts[0] === "industrias" ? INDUSTRY_PAGES.get(parts[1] ?? "") : undefined;
  if (industryPages) {
    if (parts.length === 2) {
      return checkedKey(`page:/industrias/${parts[1]}`);
    }
    if (parts.length === 3 && industryPages.has(parts[2] ?? "")) {
      return checkedKey(`page:/industrias/${parts[1]}/${parts[2]}`);
    }
    return null;
  }

  if (
    parts[0] === "preparacion" &&
    parts[1] === "guias" &&
    parts.length === 3 &&
    PREP_GUIDE_SLUGS.has(parts[2] ?? "")
  ) {
    return checkedKey(`page:/preparacion/guias/${parts[2]}`);
  }

  // Company profiles share one counter: enough to know if they are used, and no firm-by-firm log.
  if (parts[0] === "empresas" && parts.length === 2 && /^[a-z0-9-]{1,48}$/.test(parts[1] ?? "")) {
    return checkedKey("page:/empresas/ficha");
  }

  return null;
}
