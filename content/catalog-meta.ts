/**
 * Minimal industry metadata for shared navigation and lightweight client code.
 *
 * Keeping slugs, titles and the href helper separate from `content/catalog.ts` keeps the full
 * editorial catalogue out of the shared layout shell's First Load JS.
 */

export type IndustrySlug =
  | "consultoria"
  | "inteligencia-artificial"
  | "data-science"
  | "private-equity"
  | "banca-de-inversion"
  | "big-law"
  | "emprendimiento";

/**
 * Matches the Rust `Industry` enum (crates/cw-domain) used by postings and matching. It is the
 * engine's list, not the site's: an industry the engine has no rules for yet has no `rust` value.
 */
export type RustIndustry =
  | "consulting"
  | "ai"
  | "data-science"
  | "private-equity"
  | "investment-banking"
  | "big-law"
  | "entrepreneurship";

export type IndustryStatus = "live" | "preparing";

export type IndustryMeta = {
  slug: IndustrySlug;
  title: string;
  /** Short label for tight spaces (a column head, a chip). Falls back to `title` when absent. */
  short?: string;
  /**
   * The engine's name for this industry, or absent when the engine has no rules for it yet.
   * Read it through `engineIndustry` on the server; never assume it exists.
   */
  rust?: RustIndustry;
  status: IndustryStatus;
  /** Optional short fallback line for navigation menus when no custom menu line is defined. */
  line?: string;
};

/** Ordered industry index shared by navigation menus, client islands, and `content/catalog.ts`. */
export const INDUSTRY_META: readonly IndustryMeta[] = [
  { slug: "consultoria", title: "Consultoría", rust: "consulting", status: "live" },
  {
    slug: "inteligencia-artificial",
    title: "Inteligencia artificial",
    short: "IA",
    rust: "ai",
    status: "live",
  },
  { slug: "data-science", title: "Data science", rust: "data-science", status: "live" },
  { slug: "private-equity", title: "Private equity", rust: "private-equity", status: "live" },
  {
    slug: "banca-de-inversion",
    title: "Banca de inversión",
    rust: "investment-banking",
    status: "live",
  },
  { slug: "big-law", title: "Big Law", rust: "big-law", status: "live" },
  { slug: "emprendimiento", title: "Emprendimiento", rust: "entrepreneurship", status: "live" },
];

/**
 * The ten chapters of every industry hub, in reading order. The same slugs, titles and order in
 * all industries (docs/design/product-map-neon.md §3).
 */
export const SECTION_SLUGS = [
  "como-funciona",
  "subsectores",
  "el-trabajo",
  "perfiles",
  "empresas",
  "sueldos",
  "proceso",
  "ejercicio",
  "recursos",
  "personas",
] as const;

export type SectionSlug = (typeof SECTION_SLUGS)[number];

/** One title per chapter, shared by all industries. */
export const SECTION_TITLES: Readonly<Record<SectionSlug, string>> = {
  "como-funciona": "Cómo funciona",
  subsectores: "Subsectores y roles",
  "el-trabajo": "El trabajo",
  perfiles: "Perfiles y grados",
  empresas: "Empresas en España",
  sueldos: "Sueldos",
  proceso: "Proceso de selección",
  ejercicio: "Ejercicio",
  recursos: "Recursos",
  personas: "Personas",
};

export const industryHref = (slug: string) => `/industrias/${slug}`;

export const pageHref = (industry: string, page: string) => `/industrias/${industry}/${page}`;

export function getIndustryMeta(slug: string): IndustryMeta | undefined {
  return INDUSTRY_META.find((i) => i.slug === slug);
}

/**
 * Resolves a `?industria=` query value against both Spanish site slugs (`consultoria`,
 * `banca-de-inversion`, ...) and Rust engine identifiers (`consulting`, `investment-banking`, ...).
 * Unknown, empty, or malformed values return `undefined`.
 */
export function resolveIndustryMeta(
  value: string | string[] | undefined,
): IndustryMeta | undefined {
  const raw = Array.isArray(value) ? value[0] : value;
  const normalized = raw?.trim().toLowerCase();
  if (!normalized) return undefined;
  return INDUSTRY_META.find((i) => i.slug === normalized || i.rust === normalized);
}
