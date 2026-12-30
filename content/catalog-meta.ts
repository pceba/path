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

export type IndustryMeta = {
  slug: IndustrySlug;
  title: string;
  /** Optional short fallback line for navigation menus when no custom menu line is defined. */
  line?: string;
};

/** Ordered industry index shared by navigation menus and `content/catalog.ts`. */
export const INDUSTRY_META: readonly IndustryMeta[] = [
  { slug: "consultoria", title: "Consultoría" },
  { slug: "inteligencia-artificial", title: "Inteligencia artificial" },
  { slug: "data-science", title: "Data science" },
  { slug: "private-equity", title: "Private equity" },
  { slug: "banca-de-inversion", title: "Banca de inversión" },
  { slug: "big-law", title: "Big Law" },
  { slug: "emprendimiento", title: "Emprendimiento" },
];

export const industryHref = (slug: string) => `/industrias/${slug}`;
