import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { NEXT_STEP_ACTIONS } from "@/lib/next-step/actions";
import { NextStepBand } from "./NextStepBand";

describe("NextStepBand", () => {
  it("renders nothing when given an empty actions list", () => {
    expect(renderToStaticMarkup(<NextStepBand actions={[]} />)).toBe("");
  });

  it("renders a single action with default heading and landmark attributes", () => {
    const html = renderToStaticMarkup(<NextStepBand actions={[NEXT_STEP_ACTIONS.exercises]} />);
    expect(html).toContain('data-testid="next-step"');
    expect(html).toContain('aria-labelledby="next-step-title"');
    expect(html).toContain('id="next-step-title"');
    expect(html).toContain("Siguiente paso");
    expect(html).toContain('href="/preparacion/ejercicios"');
    expect(html).toContain("Hacer un ejercicio sin IA");
    expect(html).toContain("Practica sin cuenta ni clave.");
  });

  it("supports a custom heading title", () => {
    const html = renderToStaticMarkup(
      <NextStepBand actions={[NEXT_STEP_ACTIONS.fit]} title="Sigue practicando" />,
    );
    expect(html).toContain("Sigue practicando");
    expect(html).not.toContain("Siguiente paso");
  });

  it("deduplicates by href and caps output at two unique actions", () => {
    const html = renderToStaticMarkup(
      <NextStepBand
        actions={[
          NEXT_STEP_ACTIONS.alerts,
          { ...NEXT_STEP_ACTIONS.alerts, label: "Repetida" },
          NEXT_STEP_ACTIONS.tracker,
          NEXT_STEP_ACTIONS.calendar,
        ]}
      />,
    );
    expect(html).toContain('href="/alertas"');
    expect(html).toContain('href="/candidaturas"');
    expect(html).not.toContain("Repetida");
    expect(html).not.toContain('href="/calendario"');
    expect(html.match(/<li\b/g)).toHaveLength(2);
  });
});
