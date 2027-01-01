import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { PrepLibrary, type PrepCard } from "./PrepLibrary";

let mockSaved: readonly string[] = [];

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("./saved", () => ({
  useSaved: () => ({ saved: mockSaved, toggle: vi.fn() }),
}));

const SAMPLE_CARD: PrepCard = {
  slug: "entrevistas-de-caso",
  href: "/preparacion/entrevistas-de-caso",
  title: "Entrevistas de caso",
  summary: "Cómo estructurar y resolver casos de negocio.",
  industries: ["consultoria"],
  where: "Consultoría",
  ready: true,
};

describe("PrepLibrary", () => {
  beforeEach(() => {
    mockSaved = [];
  });

  it("renders static Guardar label and aria-label with toggled aria-pressed on save chips", () => {
    const unsavedHtml = renderToStaticMarkup(
      <PrepLibrary
        cards={[SAMPLE_CARD]}
        industries={[{ slug: "consultoria", title: "Consultoría" }]}
      />,
    );
    expect(unsavedHtml).toContain('aria-pressed="false"');
    expect(unsavedHtml).toContain('aria-label="Guardar: Entrevistas de caso"');
    expect(unsavedHtml).toContain(">Guardar</button>");
    expect(unsavedHtml).not.toContain("Quitar de guardados");
    expect(unsavedHtml).not.toContain(">Guardado</button>");

    mockSaved = ["p:entrevistas-de-caso"];
    const savedHtml = renderToStaticMarkup(
      <PrepLibrary
        cards={[SAMPLE_CARD]}
        industries={[{ slug: "consultoria", title: "Consultoría" }]}
      />,
    );
    expect(savedHtml).toContain('aria-pressed="true"');
    expect(savedHtml).toContain('aria-label="Guardar: Entrevistas de caso"');
    expect(savedHtml).toContain(">Guardar</button>");
    expect(savedHtml).not.toContain("Quitar de guardados");
    expect(savedHtml).not.toContain(">Guardado</button>");
  });
});
