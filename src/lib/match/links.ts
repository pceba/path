/**
 * Resolves the `link` of each expected skill to a site path and a label. It reads the catalogue
 * (all resources and pages), so the page calls it on the server and passes the small result to
 * the client component instead of shipping the catalogue to the browser.
 */
import type { Industry } from "@/lib/generated/Industry";
import { getIndustry, getPage, getPrepGuide, pageHref, prepHref } from "../../../content/catalog";
import { SKILLS, type ExpectedLink } from "./skills";

export type ResolvedLink = { href: string; label: string };

/** Key of a skill in the resolved map: `<industry>/<name>`. */
export const gapKey = (industry: Industry, name: string) => `${industry}/${name}`;

export function resolveLink(link: ExpectedLink): ResolvedLink | null {
  if (link.kind === "prep") {
    const guide = getPrepGuide(link.slug);
    return guide ? { href: prepHref(link.slug), label: `Guía: ${guide.title}` } : null;
  }
  if (link.kind === "page") {
    const industry = getIndustry(link.industry);
    const page = industry && getPage(industry, link.page);
    return industry && page
      ? { href: pageHref(link.industry, link.page), label: `${industry.title}: ${page.page.title}` }
      : null;
  }
  const industry = getIndustry(link.industry);
  return industry
    ? { href: `/recursos?industria=${link.industry}`, label: `Recursos de ${industry.title}` }
    : null;
}

/** Every expected skill's link, resolved once. */
export function resolveAllLinks(): Record<string, ResolvedLink> {
  const out: Record<string, ResolvedLink> = {};
  for (const [industry, data] of Object.entries(SKILLS.industries)) {
    for (const e of data.expected) {
      const resolved = resolveLink(e.link);
      if (resolved) out[gapKey(industry as Industry, e.name)] = resolved;
    }
  }
  return out;
}
