/**
 * The industry choices for the CV review, built from the site's catalogue so the model can point
 * at real guide pages. Pure: the server page builds the options and passes them to the client.
 */
import type { Industry as CatalogIndustry } from "../../../content/catalog";

/** One guide page the review may point at. The model answers with `slug`; the UI makes the link. */
export type GuideLink = { slug: string; title: string; href: string; summary: string };

export type IndustryOption = {
  slug: string;
  title: string;
  /** One certain sentence about the industry (from the catalogue). */
  line: string;
  /** Guide pages the review can link to; always includes the hub and the CV preparation guide. */
  guide: GuideLink[];
  /** Whether the guide has pages beyond the hub. Drives the honest "guía en preparación" note. */
  live: boolean;
};

export const CV_GUIDE: GuideLink = {
  slug: "cv-y-carta",
  title: "CV y carta de presentación",
  href: "/preparacion/cv-y-carta",
  summary: "El primer filtro de casi todos los procesos: qué contar y cómo.",
};

export function industryOptions(industries: readonly CatalogIndustry[]): IndustryOption[] {
  return industries.map((i) => ({
    slug: i.slug,
    title: i.title,
    line: i.line,
    live: i.status === "live",
    guide: [
      {
        slug: "hub",
        title: `Guía de ${i.title}`,
        href: `/industrias/${i.slug}`,
        summary: i.line,
      },
      ...[...i.sections, ...i.segments].map((p) => ({
        slug: p.slug,
        title: p.title,
        href: `/industrias/${i.slug}/${p.slug}`,
        summary: p.summary,
      })),
      CV_GUIDE,
    ],
  }));
}

export function guideBySlug(industry: IndustryOption, slug: string | null): GuideLink | null {
  if (!slug) return null;
  return industry.guide.find((g) => g.slug === slug) ?? null;
}
