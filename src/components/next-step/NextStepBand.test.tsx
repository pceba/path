import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const pathnameMock = vi.fn<() => string>();

vi.mock("next/navigation", () => ({
  usePathname: () => pathnameMock(),
}));

import { isIndustryChapterPath, NextStepBand } from "./NextStepBand";

describe("isIndustryChapterPath", () => {
  it("matches industry chapter routes, including trailing slashes and queries", () => {
    expect(isIndustryChapterPath("/industrias/consultoria/como-funciona")).toBe(true);
    expect(isIndustryChapterPath("/industrias/banca-de-inversion/proceso/")).toBe(true);
    expect(isIndustryChapterPath("/industrias/private-equity/ejercicio?x=1#top")).toBe(true);
    expect(isIndustryChapterPath("/industrias/big-law/personas")).toBe(true);
  });

  it("does not match industry hubs, the index, or other routes", () => {
    expect(isIndustryChapterPath("/")).toBe(false);
    expect(isIndustryChapterPath("/industrias")).toBe(false);
    expect(isIndustryChapterPath("/industrias/consultoria")).toBe(false);
    expect(isIndustryChapterPath("/industrias/consultoria/")).toBe(false);
    expect(isIndustryChapterPath("/preparacion/guias/entrevistas-de-caso")).toBe(false);
    expect(isIndustryChapterPath("/ofertas")).toBe(false);
  });
});

describe("NextStepBand", () => {
  it("renders nothing on industry chapter pages (handled by ChapterEnd)", () => {
    pathnameMock.mockReturnValue("/industrias/consultoria/como-funciona");
    expect(renderToStaticMarkup(<NextStepBand />)).toBe("");

    pathnameMock.mockReturnValue("/industrias/private-equity/ejercicio");
    expect(renderToStaticMarkup(<NextStepBand />)).toBe("");
  });

  it("renders nothing on suppressed hub and exercises pages", () => {
    for (const path of [
      "/preparacion",
      "/preparacion/ejercicios",
      "/comunidad",
      "/industrias/consultoria",
    ]) {
      pathnameMock.mockReturnValue(path);
      expect(renderToStaticMarkup(<NextStepBand />), path).toBe("");
    }
  });

  it("still renders the band on active tool, directory, and alerts pages", () => {
    pathnameMock.mockReturnValue("/ofertas");
    const offersHtml = renderToStaticMarkup(<NextStepBand />);
    expect(offersHtml).toContain('data-testid="next-step"');
    expect(offersHtml).toContain("Siguiente paso");
    expect(offersHtml).toContain("/alertas");

    pathnameMock.mockReturnValue("/alertas");
    const alertsHtml = renderToStaticMarkup(<NextStepBand />);
    expect(alertsHtml).toContain('data-testid="next-step"');
    expect(alertsHtml).toContain("/encaje");
    expect(alertsHtml).toContain("/calendario");
    expect(alertsHtml).not.toContain('href="/ofertas"');

    pathnameMock.mockReturnValue("/industrias");
    const industriesHtml = renderToStaticMarkup(<NextStepBand />);
    expect(industriesHtml).toContain('data-testid="next-step"');
    expect(industriesHtml).toContain("/diagnostico");
  });
});
