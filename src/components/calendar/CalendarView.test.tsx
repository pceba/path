import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { Programme } from "@/lib/calendar/types";
import { CalendarView } from "./CalendarView";

let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useSearchParams: () => mockSearchParams,
}));

const makeProgramme = (overrides: Partial<Programme>): Programme => ({
  firm: "Acme",
  industry: "consultoria",
  programme: "internship",
  opens: null,
  closes: null,
  status_note: "Proceso anual en la web oficial.",
  source_url: "https://acme.test/careers",
  checked_at: "2026-09-01",
  ...overrides,
});

describe("CalendarView", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
  });

  it("renders valid ARIA table semantics, sr-only Spanish date ranges, and proper heading levels for dated rows", () => {
    const datedProgrammes: Programme[] = [
      makeProgramme({
        firm: "Alpha Partners",
        programme: "internship",
        opens: "2026-09-10",
        closes: "2026-11-20",
      }),
      makeProgramme({
        firm: "Beta Capital",
        programme: "graduate",
        opens: "2026-10-01",
        closes: null,
      }),
      makeProgramme({
        firm: "Gamma Legal",
        programme: "off-cycle",
        opens: null,
        closes: "2026-12-15",
      }),
      makeProgramme({
        firm: "Delta Outside",
        programme: "internship",
        opens: "2028-01-10",
        closes: "2028-02-10",
      }),
    ];

    const html = renderToStaticMarkup(
      <CalendarView programmes={datedProgrammes} today="2026-09-01" />,
    );

    // Timeline ARIA table declares 13 columns and spans each track cell across 12 month columns.
    expect(html).toContain('role="table"');
    expect(html).toContain('aria-colcount="13"');
    expect(html.match(/role="columnheader"/g)).toHaveLength(13);
    expect(html.match(/role="cell" aria-colspan="12"/g)).toHaveLength(4);

    // Timeline bars expose readable Spanish date ranges via sr-only text and aligned title attributes.
    const fullRange = "Abre el 10 de septiembre de 2026, cierra el 20 de noviembre de 2026";
    const opensOnly = "Abre el 1 de octubre de 2026, cierre sin fecha";
    const closesOnly = "Apertura sin fecha, cierra el 15 de diciembre de 2026";

    expect(html).toContain(`title="${fullRange}"><span class="sr-only">${fullRange}</span>`);
    expect(html).toContain(`title="${opensOnly}"><span class="sr-only">${opensOnly}</span>`);
    expect(html).toContain(`title="${closesOnly}"><span class="sr-only">${closesOnly}</span>`);
    expect(html).toContain("Fuera de los próximos 12 meses");

    // Heading hierarchy: section h2 -> mobile month h3 -> mobile firm h4; desktop firm h3.
    expect(html).toContain('<h2 id="cal-fechas"');
    expect(html).toMatch(/<h3[^>]*>septiembre 2026<\/h3>/);
    expect(html).toMatch(/<h4[^>]*>Alpha Partners<\/h4>/);
    expect(html).toMatch(/<h3[^>]*>Alpha Partners<\/h3>/);

    // Dated Row action controls: watch button, secondary tracker button without sr-only firm suffix,
    // ghost calendar button, external official link, and per-card checked_at timestamp.
    expect(html).toContain(
      'Seguir programa<span class="sr-only"> (Alpha Partners, Prácticas)</span>',
    );
    expect(html).toMatch(/<button[^>]*secondary[^>]*>Añadir a candidaturas<\/button>/);
    expect(html).not.toContain(
      'Añadir a candidaturas<span class="sr-only"> (Alpha Partners)</span>',
    );
    expect(html).toMatch(/<button[^>]*ghost[^>]*>Añadir al calendario<\/button>/);
    expect(html).toContain(
      'Web oficial<span class="sr-only"> de Alpha Partners (se abre en una pestaña nueva)</span>',
    );
    expect(html).toContain("Comprobado el 1 de septiembre de 2026.");
  });

  it("renders h2 for the undated empty state and h4 for compact rows under h3 industry headings", () => {
    const undatedProgrammes: Programme[] = [
      makeProgramme({
        firm: "Cuatrecasas",
        industry: "big-law",
        opens: null,
        closes: null,
        checked_at: "2026-09-05",
      }),
    ];

    const html = renderToStaticMarkup(
      <CalendarView programmes={undatedProgrammes} today="2026-09-01" />,
    );

    expect(html).toMatch(/<h2[^>]*>Aún no hay fechas publicadas<\/h2>/);
    expect(html).not.toMatch(/<h3[^>]*>Aún no hay fechas publicadas<\/h3>/);
    expect(html).toContain('<h2 id="cal-sin-fechas"');
    expect(html).toMatch(/<h3[^>]*>Big Law/);
    expect(html).toMatch(/<h4[^>]*>Cuatrecasas<\/h4>/);

    // CompactRow action controls: watch button, ghost tracker button with sr-only firm suffix,
    // external official link, no .ics button, and shared section timestamp instead of per-card timestamp.
    expect(html).toContain('Seguir programa<span class="sr-only"> (Cuatrecasas, Prácticas)</span>');
    expect(html).toMatch(
      /<button[^>]*ghost[^>]*>Añadir a candidaturas<span class="sr-only"> \(Cuatrecasas\)<\/span><\/button>/,
    );
    expect(html).toContain(
      'Web oficial<span class="sr-only"> de Cuatrecasas (se abre en una pestaña nueva)</span>',
    );
    expect(html).not.toContain("Añadir al calendario");
    expect(html).not.toContain("Comprobado el ");
    expect(html).toContain("Webs oficiales comprobadas el 5 de septiembre de 2026.");
  });

  it("hides Quitar filtros when no filters are active and renders it when an industry filter is active", () => {
    const programmes: Programme[] = [
      makeProgramme({ firm: "Cuatrecasas", industry: "big-law" }),
      makeProgramme({ firm: "McKinsey", industry: "consultoria" }),
    ];

    const unfilteredHtml = renderToStaticMarkup(
      <CalendarView programmes={programmes} today="2026-09-01" />,
    );
    expect(unfilteredHtml).not.toContain("Quitar filtros");

    mockSearchParams = new URLSearchParams("industria=big-law");
    const filteredHtml = renderToStaticMarkup(
      <CalendarView programmes={programmes} today="2026-09-01" />,
    );
    expect(filteredHtml).toContain("Quitar filtros");
    expect(filteredHtml).toContain(">1<");
  });
});
