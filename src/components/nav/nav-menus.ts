import { INDUSTRY_META, industryHref, type IndustrySlug } from "../../../content/catalog-meta";
import { NAV_PILLARS, pillarItems, type NavItem, type NavPillar } from "../ui/site-data";

/**
 * The four pillars with their concrete links: `NAV_PILLARS` (site-data.ts) holds the fixed frame,
 * every industry comes from the lightweight catalog index (`catalog-meta.ts`). Header, phone
 * bottom bar and palette all read this.
 */
/**
 * One short line per industry for the menu, where the catalogue's full sentence wraps to three
 * lines. A new industry without an entry falls back to its optional metadata line.
 */
const MENU_LINES: Partial<Record<IndustrySlug, string>> = {
  consultoria: "Estrategia, gestión y tecnología.",
  "inteligencia-artificial": "Construir y evaluar sistemas de IA.",
  "data-science": "Datos y modelos para decidir.",
  "private-equity": "Comprar, mejorar y vender empresas.",
  "banca-de-inversion": "Compras, ventas y salidas a bolsa.",
  "big-law": "Grandes despachos de negocios.",
  emprendimiento: "Crear una empresa o crecer en una.",
};

export function resolvePillars(): NavPillar[] {
  return NAV_PILLARS.map((p) =>
    p.industries
      ? {
          ...p,
          items: [
            ...INDUSTRY_META.map((i) => ({
              href: industryHref(i.slug),
              label: i.title,
              text: MENU_LINES[i.slug] ?? i.line ?? "",
            })),
            ...p.items,
          ],
        }
      : p,
  );
}

/** Every link of a pillar in reading order. */
export const linksOf = (p: NavPillar): NavItem[] => pillarItems(p);

/**
 * The link of a pillar that marks the current page: the most specific href that contains the
 * path (the map `/industrias` only matches itself). On a tie the first one wins.
 */
export function currentLink(p: NavPillar, path: string): NavItem | null {
  const hits = linksOf(p).filter((l) =>
    l.href === "/industrias" ? path === l.href : path === l.href || path.startsWith(`${l.href}/`),
  );
  hits.sort((a, b) => b.href.length - a.href.length);
  return hits[0] ?? null;
}

/** True when the path is inside the pillar (any of its sections, even without a menu link). */
export const inPillar = (p: NavPillar, path: string): boolean =>
  p.match.some((m) => path === m || path.startsWith(`${m}/`));
