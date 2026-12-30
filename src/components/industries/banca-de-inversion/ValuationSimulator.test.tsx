import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ValuationSimulator } from "./ValuationSimulator";

describe("ValuationSimulator step 2 comparables table accessibility", () => {
  it("starts on step 1 by default", () => {
    const html = renderToStaticMarkup(<ValuationSimulator />);

    expect(html).toContain("Paso 1: calcular el EBITDA anual");
    expect(html).not.toContain("Tabla de comparables cotizadas");
  });

  it("renders a keyboard-focusable region wrapper, sr-only caption, and row headers on step 2", () => {
    const html = renderToStaticMarkup(<ValuationSimulator initialStep={1} />);

    expect(html).toMatch(
      /<div[^>]*tabindex="0"[^>]*role="region"[^>]*aria-label="Tabla de comparables cotizadas"[^>]*>/,
    );
    expect(html).toContain('<caption class="sr-only">Comparables cotizadas: EV y EBITDA</caption>');
    expect(html).toContain('<th scope="col">Comparable</th>');
    expect(html).toContain('<th scope="col">EV</th>');
    expect(html).toContain('<th scope="col">EBITDA</th>');
    expect(html).toContain('<th scope="row">Comparable A</th>');
    expect(html).toContain('<th scope="row">Comparable B</th>');
    expect(html).toContain('<th scope="row">Comparable C</th>');
    expect(html).not.toContain("<td>Comparable A</td>");
    expect(html).not.toContain("<td>Comparable B</td>");
    expect(html).not.toContain("<td>Comparable C</td>");
  });
});
