import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import type { Posting } from "@/lib/postings/types";
import { parseDensity } from "./logic";
import { PostingsBrowser, formatPosted } from "./PostingsBrowser";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn() }),
}));

const row = (n: number): Posting => ({
  id: `id-${n}`,
  first_seen_at: "2026-11-01T00:00:00Z",
  source: "greenhouse",
  external_id: `${n}`,
  source_url: `https://boards.example/${n}`,
  company: `Empresa ${n}`,
  title: `Analista ${n}`,
  location: "Madrid, España",
  city: "Madrid",
  remote: false,
  level: "junior",
  industry: "consulting",
  posted_at: "2026-11-01",
});

const render = (postings: Posting[], filters = {}, initialQuery = "", loadError = false) =>
  renderToStaticMarkup(
    <PostingsBrowser
      postings={postings}
      loadError={loadError}
      filters={filters}
      initialQuery={initialQuery}
      initialSort="recientes"
      pageSize={60}
    />,
  );

describe("PostingsBrowser", () => {
  it("hides the filter panel when there is nothing to filter", () => {
    const out = render([]);
    expect(out).toContain("Aún no hay ofertas");
    expect(out).toContain('href="/alertas"');
    expect(out).toContain('href="/empresas"');
    expect(out).toContain('href="/calendario"');
    expect(out).not.toContain("Industria");
    expect(out).not.toContain("Densidad");
  });

  it("shows an inline alert notice with retry instead of empty state when loadError is true", () => {
    const out = render([], {}, "", true);
    expect(out).toContain("No hemos podido cargar las ofertas ahora mismo");
    expect(out).toContain("Reintentar");
    expect(out).not.toContain("Aún no hay ofertas");
  });

  it("keeps the filters when a filter or a search is active, even with zero rows", () => {
    expect(render([], { level: "intern" })).toContain("Industria");
    expect(render([], {}, "zzz")).toContain("Industria");
  });

  it("shows the filters and the density toggle (comfortable first) when there are rows", () => {
    const out = render([row(1), row(2)]);
    expect(out).toContain("Industria");
    expect(out).toContain("Densidad de la lista");
    expect(out).toContain("Cómodo");
    expect(out).toContain("Compacto");
    expect(out).toContain("Activar alertas semanales");
    expect(out).toContain('href="/alertas"');
    expect(out.match(/data-testid="posting"/g)).toHaveLength(2);
    expect(out).not.toContain('aria-live="polite"');
  });

  it("shows a contextual search alert link in listHead when filters or keywords are active", () => {
    const out = render([row(1)], { industry: "ai", city: "Madrid", remote: true }, "analista");
    expect(out).toContain("Recibe avisos de esta búsqueda");
    expect(out).toContain(
      'href="/alertas?origen=ofertas&amp;industria=inteligencia-artificial&amp;ciudad=Madrid&amp;remoto=1&amp;puesto=analista"',
    );
  });

  it("shows Crear alerta para esta búsqueda alongside Quitar filtros on filtered or keyword zero-result searches", () => {
    const filteredOut = render([], { industry: "consulting", city: "Madrid", remote: true });
    expect(filteredOut).toContain("Crear alerta para esta búsqueda");
    expect(filteredOut).toContain("Quitar filtros");
    expect(filteredOut).toContain(
      'href="/alertas?origen=ofertas&amp;industria=consultoria&amp;ciudad=Madrid&amp;remoto=1"',
    );

    const searchOut = render([], {}, "analista");
    expect(searchOut).toContain("Crear alerta para esta búsqueda");
    expect(searchOut).toContain("Quitar filtros");
    expect(searchOut).toContain('href="/alertas?origen=ofertas&amp;puesto=analista"');
  });

  it("omits the search-filter alert CTA on zero saved postings when no search query is active", () => {
    const out = renderToStaticMarkup(
      <PostingsBrowser
        postings={[row(1)]}
        filters={{}}
        initialQuery=""
        initialSort="recientes"
        pageSize={60}
        signedIn
        savedRefs={[]}
        onlySaved
      />,
    );
    expect(out).toContain("Aún no has guardado ninguna oferta");
    expect(out).toContain("Quitar filtros");
    expect(out).not.toContain("Crear alerta para esta búsqueda");
  });

  it("shows the tracked stage badge and /candidaturas link for already-tracked postings", () => {
    const out = renderToStaticMarkup(
      <PostingsBrowser
        postings={[row(1), row(2)]}
        filters={{}}
        initialQuery=""
        initialSort="recientes"
        pageSize={60}
        signedIn
        trackedRefs={[
          {
            firm: "Empresa 1",
            role: "Analista 1",
            url: "https://boards.example/1",
            stage: "entrevista",
          },
        ]}
      />,
    );
    expect(out).toContain("En candidaturas: Entrevista");
    expect(out).toContain('href="/candidaturas"');
    expect(out.match(/data-testid="tracked-status"/g)).toHaveLength(1);
    expect(out).toContain("Añadir a candidaturas");
  });

  it("renders level and industry as inline metadata rather than Tag pills", () => {
    const out = render([row(1)]);
    expect(out).toContain("Junior");
    expect(out).toContain("Consultoría");
    expect(out.match(/metaItem/g)).toHaveLength(2);
    expect(out).not.toMatch(/class="[^"]*tag[^"]*"[^>]*>Junior</);
    expect(out).not.toMatch(/class="[^"]*tag[^"]*"[^>]*>Consultoría</);
  });

  it("shows Mis sectores only for signed-in users with saved sectors and no single industry filter", () => {
    const postings = [
      row(1),
      { ...row(2), industry: "investment-banking" as const },
      { ...row(3), industry: "big-law" as const },
    ];

    const signedOut = renderToStaticMarkup(
      <PostingsBrowser
        postings={postings}
        filters={{}}
        initialQuery=""
        initialSort="recientes"
        pageSize={60}
        signedIn={false}
        targetIndustries={["consulting", "investment-banking"]}
      />,
    );
    expect(signedOut).not.toContain("Mis sectores");

    const emptySectors = renderToStaticMarkup(
      <PostingsBrowser
        postings={postings}
        filters={{}}
        initialQuery=""
        initialSort="recientes"
        pageSize={60}
        signedIn
        targetIndustries={[]}
      />,
    );
    expect(emptySectors).not.toContain("Mis sectores");

    const overriddenByUrl = renderToStaticMarkup(
      <PostingsBrowser
        postings={postings}
        filters={{ industry: "big-law" }}
        initialQuery=""
        initialSort="recientes"
        pageSize={60}
        signedIn
        targetIndustries={["consulting", "investment-banking"]}
        initialOnlyMySectors
      />,
    );
    expect(overriddenByUrl).not.toContain("Mis sectores");

    const defaultBoard = renderToStaticMarkup(
      <PostingsBrowser
        postings={postings}
        filters={{}}
        initialQuery=""
        initialSort="recientes"
        pageSize={60}
        signedIn
        targetIndustries={["consulting", "investment-banking"]}
      />,
    );
    expect(defaultBoard).toContain("Mis sectores");
    expect(defaultBoard.match(/data-testid="posting"/g)).toHaveLength(3);

    const activeMySectors = renderToStaticMarkup(
      <PostingsBrowser
        postings={postings}
        filters={{}}
        initialQuery=""
        initialSort="recientes"
        pageSize={60}
        signedIn
        targetIndustries={["consulting", "investment-banking"]}
        initialOnlyMySectors
      />,
    );
    expect(activeMySectors).toContain("Mis sectores");
    expect(activeMySectors).toContain(
      "Filtrando por tus sectores: Consultoría, Banca de inversión.",
    );
    expect(activeMySectors.match(/data-testid="posting"/g)).toHaveLength(2);
    expect(activeMySectors).toContain("Analista 1");
    expect(activeMySectors).toContain("Analista 2");
    expect(activeMySectors).not.toContain("Analista 3");
  });
});

describe("parseDensity", () => {
  it("only accepts the two known values", () => {
    expect(parseDensity("compact")).toBe("compact");
    expect(parseDensity("comfortable")).toBe("comfortable");
    expect(parseDensity("tiny")).toBe("comfortable");
    expect(parseDensity(null)).toBe("comfortable");
  });
});

describe("formatPosted", () => {
  it("formats in Europe/Madrid with fixed month names (no hydration drift)", () => {
    // 23:30 UTC on 28 Nov is already 29 Nov in Madrid.
    expect(formatPosted("2026-11-28T23:30:00Z")).toBe("29 nov 2026");
    expect(formatPosted("2026-09-03T10:00:00Z")).toBe("3 sept 2026");
    expect(formatPosted(null)).toBeNull();
    expect(formatPosted("not a date")).toBeNull();
  });
});
