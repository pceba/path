import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InteractiveCaseShell } from "./InteractiveCaseShell";
import { NumberField, RadioQuestion, SelectField } from "./SimulatorFields";

describe("SimulatorFields accessibility states", () => {
  it("NumberField omits ARIA error and status cue before grading", () => {
    const html = renderToStaticMarkup(
      <NumberField
        id="ebitda"
        label="EBITDA anual"
        unit="M€"
        placeholder="18"
        grade={null}
        value=""
        onChange={() => {}}
      />,
    );

    expect(html).not.toContain("aria-invalid");
    expect(html).not.toContain("aria-describedby");
    expect(html).not.toContain("ebitda-status");
    expect(html).not.toContain('data-icon="success"');
    expect(html).not.toContain('data-icon="danger"');
  });

  it("NumberField renders danger icon, default Spanish cue, aria-invalid, and aria-describedby when invalid", () => {
    const html = renderToStaticMarkup(
      <NumberField
        id="ebitda"
        label="EBITDA anual"
        unit="M€"
        placeholder="18"
        grade={{
          status: "wrong",
          valid: true,
          correct: false,
          close: false,
          userValue: 12,
          expected: 18,
          diffPct: 33.33,
        }}
        value="12"
        onChange={() => {}}
      />,
    );

    expect(html).toContain('aria-invalid="true"');
    expect(html).toContain('aria-describedby="ebitda-status"');
    expect(html).toContain('id="ebitda-status"');
    expect(html).toContain('data-icon="danger"');
    expect(html).toContain("Revisa este campo");
  });

  it("NumberField renders success icon and custom hint without aria-invalid when valid", () => {
    const html = renderToStaticMarkup(
      <NumberField
        id="ebitda"
        label="EBITDA anual"
        unit="M€"
        placeholder="18"
        grade={{
          status: "exact",
          valid: true,
          correct: true,
          close: false,
          userValue: 18,
          expected: 18,
          diffPct: 0,
        }}
        hint={{ good: "Correcto: 120 M€ × 15 % = 18 M€", bad: "Revisa la multiplicación" }}
        value="18"
        onChange={() => {}}
      />,
    );

    expect(html).not.toContain("aria-invalid");
    expect(html).toContain('aria-describedby="ebitda-status"');
    expect(html).toContain('id="ebitda-status"');
    expect(html).toContain('data-icon="success"');
    expect(html).toContain("Correcto: 120 M€ × 15 % = 18 M€");
  });

  it("RadioQuestion sets aria-invalid and aria-describedby on fieldset when invalid and clears aria-invalid when valid", () => {
    const choices = [
      { id: "rag", good: true, label: "RAG" },
      { id: "ft", good: false, label: "Fine-tuning" },
    ] as const;

    const badHtml = renderToStaticMarkup(
      <RadioQuestion
        name="rag-q"
        legend="Enfoque"
        choices={choices}
        checked={true}
        value="ft"
        onChange={() => {}}
      />,
    );
    expect(badHtml).toContain('aria-invalid="true"');
    expect(badHtml).toContain('aria-describedby="rag-q-status"');
    expect(badHtml).toContain('id="rag-q-status"');
    expect(badHtml).toContain('data-icon="danger"');
    expect(badHtml).toContain("Revisa este campo");

    const goodHtml = renderToStaticMarkup(
      <RadioQuestion
        name="rag-q"
        legend="Enfoque"
        choices={choices}
        checked={true}
        value="rag"
        onChange={() => {}}
      />,
    );
    expect(goodHtml).not.toContain("aria-invalid");
    expect(goodHtml).toContain('aria-describedby="rag-q-status"');
    expect(goodHtml).toContain('data-icon="success"');
    expect(goodHtml).toContain("Correcto");
  });

  it("SelectField sets aria-invalid, aria-describedby, and status icon/text when graded", () => {
    const badHtml = renderToStaticMarkup(
      <SelectField
        id="guard-pii"
        label="Fallo 1"
        answer="pii-filter-vpc"
        checked={true}
        value=""
        onChange={() => {}}
      >
        <option value="">Elige…</option>
        <option value="pii-filter-vpc">Filtro PII</option>
      </SelectField>,
    );
    expect(badHtml).toContain('aria-invalid="true"');
    expect(badHtml).toContain('aria-describedby="guard-pii-status"');
    expect(badHtml).toContain('id="guard-pii-status"');
    expect(badHtml).toContain('data-icon="danger"');
    expect(badHtml).toContain("Revisa este campo");

    const goodHtml = renderToStaticMarkup(
      <SelectField
        id="guard-pii"
        label="Fallo 1"
        answer="pii-filter-vpc"
        checked={true}
        value="pii-filter-vpc"
        onChange={() => {}}
      >
        <option value="">Elige…</option>
        <option value="pii-filter-vpc">Filtro PII</option>
      </SelectField>,
    );
    expect(goodHtml).not.toContain("aria-invalid");
    expect(goodHtml).toContain('aria-describedby="guard-pii-status"');
    expect(goodHtml).toContain('data-icon="success"');
    expect(goodHtml).toContain("Correcto");
  });
});

describe("InteractiveCaseShell step completion semantics", () => {
  it("renders aria-hidden checkmark and sr-only (completado) text only on completed step buttons", () => {
    const html = renderToStaticMarkup(
      <InteractiveCaseShell
        industrySlug="inteligencia-artificial"
        title="Diseño RAG"
        steps={[
          { id: "s1", label: "Paso 1" },
          { id: "s2", label: "Paso 2" },
          { id: "resumen", label: "Resumen" },
        ]}
        currentStep={1}
        completedSteps={[true, false]}
        onStepChange={() => {}}
        canNext={false}
        isSummaryStep={false}
        summaryText=""
        onReset={() => {}}
      >
        <p>Contenido</p>
      </InteractiveCaseShell>,
    );

    expect(html).toContain(
      'aria-hidden="true">✓</span><span>Paso 1</span><span class="sr-only"> (completado)</span>',
    );
    expect(html).toContain("<span>Paso 2</span></button>");
  });

  it("renders stopwatch timer outside live regions and a collapsed Notas rápidas toggle", () => {
    const html = renderToStaticMarkup(
      <InteractiveCaseShell
        industrySlug="consultoria"
        title="Estimación de mercado"
        steps={[
          { id: "s1", label: "Paso 1" },
          { id: "resumen", label: "Resumen" },
        ]}
        currentStep={0}
        completedSteps={[false]}
        onStepChange={() => {}}
        canNext={true}
        isSummaryStep={false}
        summaryText="Resumen"
        onReset={() => {}}
      >
        <p>Contenido</p>
      </InteractiveCaseShell>,
    );

    expect(html).toContain('role="timer" aria-label="Tiempo de práctica"');
    expect(html).toContain(">00:00</span>");
    expect(html).toContain("Iniciar cronómetro");
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain(">Notas rápidas</button>");
    expect(html).not.toContain("<textarea");
  });
});
