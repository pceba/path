import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IndustrySlug } from "../../../../../content/catalog-meta";

let mockParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useSearchParams: () => mockParams,
}));

import {
  CvGuideHeaderActions,
  CvGuideSectorBanner,
  CvGuideSectorCards,
  type CvGuideSectorCardItem,
} from "./CvGuideIndustryIslands";

const SAMPLE_ITEMS: readonly CvGuideSectorCardItem[] = [
  {
    sector: "Banca de inversión y private equity",
    focus: "Precisión numérica y foco financiero",
    href: "/industrias/banca-de-inversion/proceso",
    linkLabel: "Ver proceso de Banca de inversión",
    slugs: ["banca-de-inversion", "private-equity"],
    points: ["Cero erratas de alineación."],
  },
  {
    sector: "Big Law",
    focus: "Expediente, idiomas y redacción exacta",
    href: "/industrias/big-law/proceso",
    linkLabel: "Ver proceso de Big Law",
    slugs: ["big-law"],
    points: ["Formación jurídica detallada."],
  },
];

const MATCHING_SLUGS: readonly IndustrySlug[] = ["banca-de-inversion", "private-equity", "big-law"];

describe("CvGuideIndustryIslands", () => {
  beforeEach(() => {
    mockParams = new URLSearchParams();
  });

  it("renders default CTAs, no banner, and no active card when ?industria= is absent or invalid", () => {
    for (const query of ["", "industria=invalid-slug"]) {
      mockParams = new URLSearchParams(query);
      const actions = renderToStaticMarkup(<CvGuideHeaderActions />);
      expect(actions).toContain('href="/preparacion/cv/revisar"');
      expect(actions).toContain('href="/encaje"');

      expect(renderToStaticMarkup(<CvGuideSectorBanner matchingSlugs={MATCHING_SLUGS} />)).toBe("");

      const cards = renderToStaticMarkup(<CvGuideSectorCards items={SAMPLE_ITEMS} />);
      expect(cards).not.toContain('data-active="true"');
      expect(cards).not.toContain("Tu sector");
    }
  });

  it("forwards ?industria= to CTAs, renders banner with anchor link, and highlights matching card", () => {
    mockParams = new URLSearchParams("industria=banca-de-inversion");

    const actions = renderToStaticMarkup(<CvGuideHeaderActions />);
    expect(actions).toContain('href="/preparacion/cv/revisar?industria=banca-de-inversion"');
    expect(actions).toContain('href="/encaje?industria=banca-de-inversion"');

    const banner = renderToStaticMarkup(<CvGuideSectorBanner matchingSlugs={MATCHING_SLUGS} />);
    expect(banner).toContain('aria-label="Sector activo"');
    expect(banner).toContain("Banca de inversión");
    expect(banner).toContain('href="#que-cambia-segun-el-sector"');
    expect(banner).toContain('href="/preparacion/cv"');

    const cards = renderToStaticMarkup(<CvGuideSectorCards items={SAMPLE_ITEMS} />);
    expect(cards).toContain('data-active="true"');
    expect(cards).toContain("Tu sector");
  });

  it("omits the anchor link in the banner when the valid industry has no dedicated sector card", () => {
    mockParams = new URLSearchParams("industria=emprendimiento");

    const banner = renderToStaticMarkup(<CvGuideSectorBanner matchingSlugs={MATCHING_SLUGS} />);
    expect(banner).toContain("Emprendimiento");
    expect(banner).not.toContain('href="#que-cambia-segun-el-sector"');
    expect(banner).toContain('href="/preparacion/cv"');
  });
});
