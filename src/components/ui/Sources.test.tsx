import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatReviewerLabel, ReviewedBy } from "./Sources";

describe("formatReviewerLabel", () => {
  it("maps the founder role slug to plain Spanish regardless of case or whitespace", () => {
    expect(formatReviewerLabel("founder")).toBe("el equipo fundador");
    expect(formatReviewerLabel("  Founder ")).toBe("el equipo fundador");
  });

  it("preserves already-localized and named reviewer strings", () => {
    expect(formatReviewerLabel("el equipo fundador")).toBe("el equipo fundador");
    expect(formatReviewerLabel("María López")).toBe("María López");
  });
});

describe("ReviewedBy", () => {
  it("renders 'el equipo fundador' when given the 'founder' slug", () => {
    const out = renderToStaticMarkup(
      <ReviewedBy reviewer="founder" reviewedAt="2026-12-03" today="2026-12-10" />,
    );
    expect(out).toContain("Revisado por <strong>el equipo fundador</strong>");
    expect(out).not.toContain("Revisado por <strong>founder</strong>");
  });

  it("preserves pending reviewer behavior without rendering 'Revisado por'", () => {
    const out = renderToStaticMarkup(
      <ReviewedBy reviewer="pendiente" reviewedAt="2026-12-03" today="2026-12-10" />,
    );
    expect(out).toContain("Fuentes leídas el ");
    expect(out).toContain("Falta la revisión de un profesional del sector");
    expect(out).not.toContain("Revisado por");
  });
});
