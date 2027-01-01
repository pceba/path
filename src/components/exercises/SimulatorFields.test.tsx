import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { InteractiveCaseShell } from "./InteractiveCaseShell";
import { CheckboxQuestion, NumberField, RadioQuestion, SelectField } from "./SimulatorFields";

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

  it('RadioQuestion renders role="radiogroup" on fieldset, sets aria-invalid when invalid, and clears aria-invalid when valid or unchecked', () => {
    const choices = [
      { id: "rag", good: true, label: "RAG" },
      { id: "ft", good: false, label: "Fine-tuning" },
    ] as const;

    const initialHtml = renderToStaticMarkup(
      <RadioQuestion
        name="rag-q"
        legend="Enfoque"
        choices={choices}
        checked={false}
        value={null}
        onChange={() => {}}
      />,
    );
    expect(initialHtml).toContain('role="radiogroup"');
    expect(initialHtml).not.toContain("aria-invalid");
    expect(initialHtml).not.toContain("aria-describedby");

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
    expect(badHtml).toContain('role="radiogroup"');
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
    expect(goodHtml).toContain('role="radiogroup"');
    expect(goodHtml).not.toContain("aria-invalid");
    expect(goodHtml).toContain('aria-describedby="rag-q-status"');
    expect(goodHtml).toContain('data-icon="success"');
    expect(goodHtml).toContain("Correcto");
  });

  it("CheckboxQuestion omits aria-invalid on fieldset and marks only erroneous checkboxes after grading", () => {
    const choices = [
      { id: "structural", good: true, label: "Troceado estructural" },
      { id: "hybrid", good: true, label: "Búsqueda híbrida" },
      { id: "fixed", good: false, label: "Ventanas fijas" },
      { id: "dense", good: false, label: "Solo densa" },
    ] as const;

    const initialHtml = renderToStaticMarkup(
      <CheckboxQuestion
        id="retrieval"
        legend="Componentes"
        choices={choices}
        checked={false}
        values={[]}
        onToggle={() => {}}
      />,
    );
    expect(initialHtml).toContain("<fieldset");
    expect(initialHtml).not.toContain('role="radiogroup"');
    expect(initialHtml).not.toContain("aria-invalid");
    expect(initialHtml).not.toContain("aria-describedby");
    expect(initialHtml).not.toContain("retrieval-status");
    expect(initialHtml).not.toContain('data-icon="success"');
    expect(initialHtml).not.toContain('data-icon="danger"');

    // structural (good, checked -> good), hybrid (good, unchecked -> bad/Falta marcar),
    // fixed (bad, checked -> bad/No incluir), dense (bad, unchecked -> undefined)
    const badHtml = renderToStaticMarkup(
      <CheckboxQuestion
        id="retrieval"
        legend="Componentes"
        choices={choices}
        checked={true}
        values={["structural", "fixed"]}
        onToggle={() => {}}
        statusText={{
          good: "Correcto: 2 bloques clave seleccionados",
          bad: "Revisa los bloques marcados y los que faltan",
        }}
      />,
    );
    const badFieldsetTag = badHtml.match(/<fieldset[^>]*>/)?.[0] ?? "";
    expect(badFieldsetTag).not.toContain("aria-invalid");
    expect(badFieldsetTag).toContain('aria-describedby="retrieval-status"');
    const badInputs = badHtml.match(/<input[^>]*>/g) ?? [];
    expect(badInputs).toHaveLength(4);
    expect(badInputs[0]).not.toContain("aria-invalid");
    expect(badInputs[1]).toContain('aria-invalid="true"');
    expect(badInputs[2]).toContain('aria-invalid="true"');
    expect(badInputs[3]).not.toContain("aria-invalid");
    expect(badHtml).toContain("Correcto");
    expect(badHtml).toContain("Falta marcar");
    expect(badHtml).toContain("No incluir");
    expect(badHtml).toContain('id="retrieval-status"');
    expect(badHtml).toContain("Revisa los bloques marcados y los que faltan");

    const goodHtml = renderToStaticMarkup(
      <CheckboxQuestion
        id="retrieval"
        legend="Componentes"
        choices={choices}
        checked={true}
        values={["structural", "hybrid"]}
        onToggle={() => {}}
        statusText={{
          good: "Correcto: 2 bloques clave seleccionados",
          bad: "Revisa los bloques marcados y los que faltan",
        }}
      />,
    );
    expect(goodHtml).not.toContain("aria-invalid");
    expect(goodHtml).toContain('aria-describedby="retrieval-status"');
    expect(goodHtml).toContain('data-icon="success"');
    expect(goodHtml).toContain("Correcto: 2 bloques clave seleccionados");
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
