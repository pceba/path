import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ResourceLibrary, type ResourceServerFilters } from "./ResourceLibrary";

let mockSearchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => mockSearchParams,
}));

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
});
