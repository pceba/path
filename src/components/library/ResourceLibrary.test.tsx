import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ResourceLibrary, type ResourceCard, type ResourceServerFilters } from "./ResourceLibrary";

let mockSearchParams = new URLSearchParams();
let mockSaved: readonly string[] = [];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => mockSearchParams,
}));

vi.mock("./saved", () => ({
  useSaved: () => ({ saved: mockSaved, toggle: vi.fn() }),
}));

const SAMPLE_CARD: ResourceCard = {
  id: "case-interview-secrets",
  title: "Case Interview Secrets",
  url: "https://example.com/book",
  type: "libro",
  typeLabel: "Libro",
  publisher: "Victor Cheng",
  industries: "Consultoría",
  industrySlugs: ["consultoria"],
  note: "Guía clásica de entrevistas de caso.",
  checked: "2026-06-01",
  checkedLabel: "1 jun 2026",
};

const SERVER_FILTERS: ResourceServerFilters = {
  basePath: "/recursos",
  industry: "consultoria",
  type: null,
  industries: [
    { slug: "consultoria", title: "Consultoría" },
    { slug: "big-law", title: "Big Law" },
  ],
  types: [
    { slug: "guia", label: "Guías" },
    { slug: "libro", label: "Libros" },
  ],
};

describe("ResourceLibrary", () => {
  beforeEach(() => {
    mockSearchParams = new URLSearchParams();
    mockSaved = [];
  });

  it("omits Quitar filtros on server-empty state when no filters are active", () => {
    const html = renderToStaticMarkup(
      <ResourceLibrary
        cards={[]}
        emptyText="Todavía no hay recursos revisados con estos filtros."
        activeFilters={0}
        resetHref="/recursos"
      />,
    );

    expect(html).toContain("Sin recursos");
    expect(html).not.toContain("Quitar filtros");
  });

  it("renders Quitar filtros on server-empty state when server filters are active", () => {
    const html = renderToStaticMarkup(
      <ResourceLibrary
        cards={[]}
        emptyText="Todavía no hay recursos revisados con estos filtros."
        activeFilters={2}
        resetHref="/recursos"
      />,
    );

    expect(html).toContain("Sin recursos");
    expect(html).toContain("Quitar filtros");
  });

  it("preserves q and guardados in rendered industry and type chip links", () => {
    mockSearchParams = new URLSearchParams("q=caso&guardados=1");

    const html = renderToStaticMarkup(
      <ResourceLibrary
        cards={[]}
        emptyText="Todavía no hay recursos revisados con estos filtros."
        activeFilters={1}
        resetHref="/recursos"
        serverFilters={SERVER_FILTERS}
      />,
    );

    expect(html).toContain('href="/recursos?q=caso&amp;guardados=1"');
    expect(html).toContain('href="/recursos?industria=big-law&amp;q=caso&amp;guardados=1"');
    expect(html).toContain(
      'href="/recursos?industria=consultoria&amp;tipo=libro&amp;q=caso&amp;guardados=1"',
    );
  });

  it("renders static Guardar label and aria-label with toggled aria-pressed on save chips", () => {
    const unsavedHtml = renderToStaticMarkup(
      <ResourceLibrary cards={[SAMPLE_CARD]} emptyText="Sin recursos." />,
    );
    expect(unsavedHtml).toContain('aria-pressed="false"');
    expect(unsavedHtml).toContain('aria-label="Guardar: Case Interview Secrets"');
    expect(unsavedHtml).toContain(">Guardar</button>");
    expect(unsavedHtml).not.toContain("Quitar de guardados");
    expect(unsavedHtml).not.toContain(">Guardado</button>");

    mockSaved = ["r:case-interview-secrets"];
    const savedHtml = renderToStaticMarkup(
      <ResourceLibrary cards={[SAMPLE_CARD]} emptyText="Sin recursos." />,
    );
    expect(savedHtml).toContain('aria-pressed="true"');
    expect(savedHtml).toContain('aria-label="Guardar: Case Interview Secrets"');
    expect(savedHtml).toContain(">Guardar</button>");
    expect(savedHtml).not.toContain("Quitar de guardados");
    expect(savedHtml).not.toContain(">Guardado</button>");
  });
});
