import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChapterEnd, type ChapterEndProps } from "./ChapterEnd";

const BASE: ChapterEndProps = {
  industry: { slug: "consultoria", title: "Consultoría" },
  currentSlug: "empresas",
  pagePath: "/industrias/consultoria/empresas",
  pageTitle: "Consultoría: Empresas en España",
  prev: {
    href: "/industrias/consultoria/perfiles",
    title: "Perfiles y grados",
    summary: "Los grados y perfiles de entrada.",
  },
  next: {
    href: "/industrias/consultoria/sueldos",
    title: "Sueldos",
    summary: "Solo estudios citados, con su año y sus límites.",
  },
  relatedLinks: [
    {
      href: "/preparacion/guias/entrevistas-de-caso",
      title: "Entrevistas de caso",
      summary: "Guía de preparación",
    },
    {
      href: "/preparacion/guias/assessment-centres",
      title: "Assessment centres",
      summary: "Guía de preparación",
    },
    {
      href: "/preparacion/cv",
      title: "CV y carta de presentación",
      summary: "Guía de preparación",
    },
    {
      href: "/industrias/private-equity",
      title: "Private equity",
      summary: "También usa: entrevistas de caso",
    },
    {
      href: "/industrias/banca-de-inversion",
      title: "Banca de inversión",
      summary: "También usa: assessment centres",
    },
  ],
  sources: [
    {
      title: "Fuente uno",
      url: "https://example.com/1",
      publisher: "Ejemplo",
      accessed: "2026-11-01",
    },
  ],
  cited: [1],
  reviewed: { by: "Equipo editorial", at: "2026-11-15", next: "2027-05-15" },
};

describe("ChapterEnd", () => {
  it("renders a primary next card with summary, quiet previous link, up to 4 related links, and colophon", () => {
    const html = renderToStaticMarkup(<ChapterEnd {...BASE} />);

    expect(html).toContain('aria-label="Anterior y siguiente"');
    expect(html).toContain('rel="next"');
    expect(html).toContain("Siguiente");
    expect(html).toContain("Sueldos");
    expect(html).toContain("Solo estudios citados, con su año y sus límites.");
    expect(html).toContain('rel="prev"');
    expect(html).toContain("Anterior:");
    expect(html).toContain("Perfiles y grados");

    // Capped at 4 related links (5th item is dropped).
    expect(html).toContain("Entrevistas de caso");
    expect(html).toContain("Private equity");
    expect(html).not.toContain("Banca de inversión");

    // Sources, review stamp, and error report remain present and accessible.
    expect(html).toContain('aria-label="Fuentes"');
    expect(html).toContain("Ver la fuente");
    expect(html).toContain("Revisado por");
    expect(html).toContain('aria-label="Informar de un error"');
  });

  it("handles a chapter with no previous link cleanly", () => {
    const html = renderToStaticMarkup(<ChapterEnd {...BASE} prev={undefined} />);

    expect(html).toContain('rel="next"');
    expect(html).not.toContain('rel="prev"');
    expect(html).not.toContain("Anterior:");
  });

  it("points the final chapter to the industry exercise and offers a quiet hub link", () => {
    const html = renderToStaticMarkup(
      <ChapterEnd
        {...BASE}
        currentSlug="personas"
        prev={{ href: "/industrias/consultoria/recursos", title: "Recursos" }}
        next={undefined}
      />,
    );

    expect(html).toContain('href="/industrias/consultoria/ejercicio"');
    expect(html).toContain("Probar el ejercicio de Consultoría");
    expect(html).toContain('href="/industrias/consultoria"');
    expect(html).toContain("Anterior:");
    expect(html).toContain("Recursos");
  });

  it("avoids em dashes and middle dots in rendered copy", () => {
    const html = renderToStaticMarkup(<ChapterEnd {...BASE} />);
    expect(html).not.toMatch(/[—·]/);
  });
});
