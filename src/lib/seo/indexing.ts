import type { IndustrySlug } from "../../../content/catalog";

/**
 * Industries whose hub and chapter pages are ready for search engines.
 * Every other industry stays browsable on the site, carries `noindex, follow`,
 * and is omitted from the sitemap until professionally reviewed.
 */
export const INDEXED_INDUSTRIES = ["consultoria"] as const satisfies readonly IndustrySlug[];

const INDEXED_SET: ReadonlySet<string> = new Set(INDEXED_INDUSTRIES);

/**
 * Returns whether a public site path should be indexed by search engines.
 * Non-industry public routes (including `/industrias` itself) return true;
 * industry hubs (`/industrias/<slug>`) and their chapters (`/industrias/<slug>/...`)
 * return true only when `<slug>` is listed in `INDEXED_INDUSTRIES`.
 */
export function isIndexablePath(path: string): boolean {
  const pathname = (path.split(/[?#]/, 1)[0] ?? "").trim();
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] === "industrias" && segments.length >= 2) {
    return INDEXED_SET.has(segments[1]!);
  }
  return true;
}
