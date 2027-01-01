import { describe, expect, it } from "vitest";
import { formatDiagnosticShareText, formatExhibitShareText } from "./format";

describe("share formatters", () => {
  it("formats a clean zero-tracking diagnostic summary", () => {
    const text = formatDiagnosticShareText({
      topLabel: "Consultoría",
      secondLabel: "Banca de inversión",
    });
    expect(text).toContain("Consultoría y Banca de inversión");
    expect(text).toContain("https://pathcareers.app/diagnostico");
    expect(text).not.toMatch(/utm_|ref=|tracking/i);
  });

  it("formats a chart reading summary with accuracy and timed mode", () => {
    const timed = formatExhibitShareText({
      correct: 5,
      total: 6,
      sectorLabel: "Consultoría",
      timedMode: true,
    });
    expect(timed).toContain("ronda de lectura de gráficos en Path");
    expect(timed).not.toContain("Exhibit Drill");
    expect(timed).toContain("5/6 aciertos (83 %)");
    expect(timed).toContain("Consultoría (Contrarreloj 90 s)");
    expect(timed).toContain("https://pathcareers.app/preparacion/ejercicios");
    expect(timed).not.toMatch(/utm_|ref=|tracking/i);
    expect(timed).not.toContain("Exhibit Drill");
    expect(timed).not.toContain("Sprint 90 s");

    const untimed = formatExhibitShareText({
      correct: 0,
      total: 0,
      sectorLabel: "Todos los sectores",
      timedMode: false,
    });
    expect(untimed).toContain("0/0 aciertos (0 %)");
    expect(untimed).not.toContain("Contrarreloj 90 s");
  });
});
