import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CaseSimulator } from "./CaseSimulator";

describe("CaseSimulator on InteractiveCaseShell", () => {
  it("renders all 7 step pills with Resultado disabled and Tabla 1 pending on step 0", () => {
    const html = renderToStaticMarkup(<CaseSimulator />);

    expect(html).toContain("Estimación de mercado: cafetería en estación de tren");
    expect(html).toContain("Tabla 1: Datos de la estación (ficticios)");
    expect(html).toContain("Tabla 1 y el embudo de demanda permanecen visibles mientras calculas.");
    expect(html).not.toContain("Exhibit 1");
    for (const label of [
      "Enunciado",
      "Preguntas",
      "Estructura",
      "Datos",
      "Cálculo",
      "Síntesis",
      "Resultado",
    ]) {
      expect(html).toContain(`<span>${label}</span>`);
    }
    expect(html).toMatch(/<button[^>]*disabled=""[^>]*><span>Resultado<\/span><\/button>/);
    expect(html).toContain("Pendiente");
    expect(html).not.toContain("40.000");
    expect(html).toContain("Reiniciar");
  });

  it("unlocks the four Tabla 1 values on Datos and keeps them visible on Cálculo inside a form", () => {
    const datosHtml = renderToStaticMarkup(<CaseSimulator initialStep={3} />);
    expect(datosHtml).toContain("Tabla 1");
    expect(datosHtml).not.toContain("Exhibit 1");
    expect(datosHtml).toContain("40.000");
    expect(datosHtml).toContain("18 %");
    expect(datosHtml).toContain("60 %");
    expect(datosHtml).toContain("25 %");
    expect(datosHtml).not.toContain("1.080");

    const calcHtml = renderToStaticMarkup(<CaseSimulator initialStep={4} />);
    expect(calcHtml).toContain("40.000");
    expect(calcHtml).toContain("18 %");
    expect(calcHtml).toContain("60 %");
    expect(calcHtml).toContain("25 %");
    expect(calcHtml).toContain("<form");
    expect(calcHtml).toContain('type="submit"');
    expect(calcHtml).toContain("Comprobar");
    expect(calcHtml).toContain("cafés/día");
    expect(calcHtml).not.toContain(">1.080<");
  });

  it("reveals 1.080 in the demand funnel and shows Copiar resumen on Resultado", () => {
    const html = renderToStaticMarkup(<CaseSimulator initialStep={6} />);
    expect(html).toContain("1.080");
    expect(html).toContain("Copiar resumen");
    expect(html).toContain("Respuesta modelo");
  });
});
