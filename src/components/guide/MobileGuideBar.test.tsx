import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getIndustry } from "../../../content/catalog";
import type { TocItem } from "./headings";
import { MobileGuideBar } from "./MobileGuideBar";

const CONSULTING = getIndustry("consultoria")!;
const SAMPLE_TOC: TocItem[] = [
  { id: "en-30-segundos", title: "En 30 segundos" },
  { id: "que-vende-una-consultora", title: "Qué vende una consultora" },
  { id: "como-se-organiza-un-proyecto", title: "Cómo se organiza un proyecto" },
];

describe("MobileGuideBar", () => {
  it("renders a single sticky trigger with current chapter title, compact counter, and dialog trigger attributes", () => {
    const html = renderToStaticMarkup(
      <MobileGuideBar industry={CONSULTING} current="como-funciona" toc={SAMPLE_TOC} />,
    );

    expect(html).toContain("data-mobile-guide-bar");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toContain("Cómo funciona");
    expect(html).toContain("1/10");
    expect(html).toContain("Índice");
  });

  it("renders the unified bottom Sheet with numbered chapters, hub link, and current chapter marked", () => {
    const html = renderToStaticMarkup(
      <MobileGuideBar industry={CONSULTING} current="proceso" toc={SAMPLE_TOC} />,
    );

    expect(html).toContain('data-placement="bottom"');
    expect(html).toContain("Consultoría");
    expect(html).toContain('aria-label="En esta guía"');
    expect(html).toContain("Resumen");
    expect(html).toContain('href="/industrias/consultoria"');
    // Plain numerals, no leading zeros (docs/decisions.md 017).
    for (const n of ["1", "7", "10"]) expect(html).toContain(`>${n}</span>`);
    expect(html).not.toContain(">07<");
    expect(html).toContain("7/10");
    // Current chapter carries aria-current="page".
    expect(html).toContain('aria-current="page" href="/industrias/consultoria/proceso"');
  });

  it("keeps 'En esta página' heading links in the DOM under the current chapter even while closed", () => {
    const html = renderToStaticMarkup(
      <MobileGuideBar industry={CONSULTING} current="como-funciona" toc={SAMPLE_TOC} />,
    );

    expect(html).toContain('aria-label="En esta página"');
    expect(html).toContain('href="#en-30-segundos"');
    expect(html).toContain('href="#que-vende-una-consultora"');
    expect(html).toContain('href="#como-se-organiza-un-proyecto"');
  });

  it("omits 'En esta página' when there are fewer than 2 headings", () => {
    const html = renderToStaticMarkup(
      <MobileGuideBar
        industry={CONSULTING}
        current="como-funciona"
        toc={[{ id: "unico", title: "Único apartado" }]}
      />,
    );

    expect(html).not.toContain('aria-label="En esta página"');
    expect(html).not.toContain('href="#unico"');
  });

  it("avoids em dashes and middle dots in rendered copy", () => {
    const html = renderToStaticMarkup(
      <MobileGuideBar industry={CONSULTING} current="proceso" toc={SAMPLE_TOC} />,
    );
    expect(html).not.toMatch(/[—·]/);
  });
});
