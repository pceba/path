import { INDUSTRIES, industryHref } from "../../../content/catalog";
import { NAV_PILLARS, pillarItems, type NavItem, type NavPillar } from "../ui/site-data";

/**
 * The four pillars with their concrete links: `NAV_PILLARS` (site-data.ts) holds the fixed frame,
 * the six industries come from the catalog. Header, phone bottom bar and palette all read this.
 */
export type Pillar = Omit<NavPillar, "items"> & { items: readonly NavItem[] };

export function resolvePillars(): Pillar[] {
  return NAV_PILLARS.map((p) =>
    p.industries
      ? {
          ...p,
          items: INDUSTRIES.map((i) => ({
            href: industryHref(i.slug),
            label: i.title,
            text: i.line,
          })),
        }
      : p,
  );
}

/** Every link of a pillar in reading order. */
export const linksOf = (p: Pillar): NavItem[] => pillarItems(p);

/**
 * The link of a pillar that marks the current page: the most specific href that contains the
 * path (the map `/industrias` only matches itself). On a tie the first one wins.
 */
export function currentLink(p: Pillar, path: string): NavItem | null {
  const hits = linksOf(p).filter((l) =>
    l.href === "/industrias" ? path === l.href : path === l.href || path.startsWith(`${l.href}/`),
  );
  hits.sort((a, b) => b.href.length - a.href.length);
  return hits[0] ?? null;
}

/** True when the path is inside the pillar (any of its sections, even without a menu link). */
export const inPillar = (p: Pillar, path: string): boolean =>
  p.match.some((m) => path === m || path.startsWith(`${m}/`));
