import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { guideMdxComponents } from "./article";
import { ComparisonTable, StudyCards } from "./StudyCards";

describe("StudyCards", () => {
  const items = [
    {
      id: "estrategia",
      title: "Estrategia",
      badge: "Alta dirección",
      content: <p>Asesoramiento en crecimiento y fusiones.</p>,
    },
    {
      id: "big-four",
      title: "Big Four",
      content: <p>Consultoría dentro de firmas multidisciplinares.</p>,
    },
  ];

  it("renders all cards openly without collapsed details elements so content is searchable", () => {
    const html = renderToStaticMarkup(<StudyCards label="Tipos de firma" items={items} />);

    expect(html).toContain("<ul");
    expect(html).toContain('aria-label="Tipos de firma"');
    expect(html).toContain('data-columns="2"');
    expect(html).toContain('id="estrategia"');
    expect(html).toContain("<h3");
    expect(html).toContain("Estrategia");
    expect(html).toContain("Alta dirección");
    expect(html).toContain("Asesoramiento en crecimiento y fusiones.");
    expect(html).toContain("Big Four");
    expect(html).not.toContain("<details");
    expect(html).not.toContain("<summary");
  });

  it("supports single-column layout and h4 heading level", () => {
    const html = renderToStaticMarkup(<StudyCards items={items} columns={1} headingLevel="h4" />);

    expect(html).toContain('data-columns="1"');
    expect(html).toContain("<h4");
    expect(html).not.toContain("<h3");
  });

  it("avoids em dashes and middle dots", () => {
    const html = renderToStaticMarkup(<StudyCards items={items} />);
    expect(html).not.toMatch(/[—·]/);
  });
});

describe("ComparisonTable", () => {
  const html = renderToStaticMarkup(
    <ComparisonTable
      caption="Pruebas digitales y reglas sobre IA"
      columns={["Firma", "Prueba online", "Uso de IA"]}
      rows={[
        {
          id: "bain",
          label: "Bain",
          badge: "30 a 40 min",
          cells: ["Sova o TestGorilla", "Estrictamente prohibida"],
        },
        {
          id: "mckinsey",
          label: "McKinsey",
          cells: ["Solve", "Permitida para preparar, prohibida en directo"],
        },
      ]}
    />,
  );

  it("renders a native table inside a focusable named scroll region without data-label", () => {
    const captionIdMatch = html.match(/<figcaption id="([^"]+)"/);
    expect(captionIdMatch).not.toBeNull();
    const captionId = captionIdMatch?.[1] ?? "";

    expect(html).toContain("<figure");
    expect(html).toContain("Pruebas digitales y reglas sobre IA");
    expect(html).toMatch(
      new RegExp(
        `<div[^>]*role="region"[^>]*tabindex="0"[^>]*aria-labelledby="${captionId.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"[^>]*><table[^>]*>`,
      ),
    );
    expect(html).toContain(`<table class="`);
    expect(html).toContain(`aria-labelledby="${captionId}"`);
    expect(html).not.toMatch(/<table[^>]*tabindex=/);
    expect(html).toContain('scope="col"');
    expect(html).toContain('scope="row"');
    expect(html).not.toContain("data-label=");
    expect(html).toContain("Sova o TestGorilla");
    expect(html).toContain("30 a 40 min");
  });

  it("is imported explicitly by MDX files instead of eagerly registered in guideMdxComponents", () => {
    const map = guideMdxComponents((s) => s);
    expect(map.StudyCards).toBeUndefined();
    expect(map.ComparisonTable).toBeUndefined();
  });

  it("avoids em dashes and middle dots", () => {
    expect(html).not.toMatch(/[—·]/);
  });
});
