"use client";

import { useId, useMemo, useState, type SubmitEvent } from "react";
import {
  InteractiveCaseShell,
  VerdictBanner,
  type CaseShellDraftConfig,
  type SimulatorStepMeta,
} from "@/components/exercises/InteractiveCaseShell";
import {
  isDraftRecord,
  readDraftBoolean,
  readDraftNullableString,
  readDraftNumber,
  readDraftString,
} from "@/lib/exercises/simulator-draft";
import {
  computeValuationBridge,
  formatSpanishNumber,
  gradeNumeric,
  type NumericGradeResult,
} from "@/lib/exercises/simulators";
import { NumberField, RadioQuestion } from "@/components/exercises/SimulatorFields";
import sim from "@/components/exercises/simulator.module.css";
import styles from "./valuation-simulator.module.css";

const STEPS: readonly SimulatorStepMeta[] = [
  { id: "ebitda", label: "Paso 1: EBITDA" },
  { id: "multiplo", label: "Paso 2: Comparables" },
  { id: "ev", label: "Paso 3: EV" },
  { id: "equity", label: "Paso 4: Puente Equity" },
  { id: "resumen", label: "Resumen" },
];

const EBITDA_CHOICES = [
  {
    id: "before-interest",
    good: true,
    label:
      "Porque el Enterprise Value corresponde a acreedores y accionistas, y el EBITDA se mide antes de intereses.",
  },
  {
    id: "higher",
    good: false,
    label: "Porque el EBITDA siempre es una cifra mayor y hace parecer más barata la empresa.",
  },
  {
    id: "tax-rule",
    good: false,
    label: "Porque la normativa contable prohíbe usar beneficio neto en valoraciones de M&A.",
  },
] as const;

const RANGE_CHOICES = [
  { id: "8-10", good: true, label: "Rango de 8,0x a 10,0x (mediana 9,0x)" },
  { id: "7-9", good: false, label: "Rango de 7,0x a 9,0x (mediana 8,0x)" },
  { id: "9-11", good: false, label: "Rango de 9,0x a 11,0x (mediana 10,0x)" },
] as const;

function ValuationBridgeSvg({
  multiple,
  evUnlocked,
  bridgeUnlocked,
}: {
  multiple: number;
  evUnlocked: boolean;
  bridgeUnlocked: boolean;
}) {
  const bridge = computeValuationBridge(18, multiple, 38, 8, 12);
  const maxVal = 210;
  const chartBottom = 148;
  const chartTop = 26;
  const scale = (chartBottom - chartTop) / maxVal;

  const evH = Math.max(8, bridge.evM * scale);
  const evY = chartBottom - evH;

  const debtH = Math.max(6, 38 * scale);
  const debtTopY = evY;
  const afterDebtY = debtTopY + debtH;

  const cashH = Math.max(6, 8 * scale);
  const afterCashY = afterDebtY - cashH;

  const eqH = Math.max(8, bridge.equityM * scale);
  const eqY = chartBottom - eqH;

  return (
    <div className={sim.visualWrap}>
      <div className={sim.visualHead}>
        <h4 className={sim.visualTitle}>Puente en vivo: Enterprise Value a Equity Value</h4>
        <p className={sim.visualMeta}>
          Múltiplo aplicado: {formatSpanishNumber(multiple, 1)}x, EBITDA 18 M€
        </p>
      </div>

      <svg
        className={sim.svg}
        viewBox="0 0 560 182"
        role="img"
        aria-label={
          bridgeUnlocked
            ? `Puente de valoración a ${formatSpanishNumber(multiple, 1)}x: Enterprise Value ${formatSpanishNumber(bridge.evM)} millones, menos deuda bruta 38 millones, más caja 8 millones, igual a Equity Value ${formatSpanishNumber(bridge.equityM)} millones (${formatSpanishNumber(bridge.pricePerShare, 2)} euros por acción).`
            : "Puente de valoración interactivo de Ibérica de Componentes S.A. que se completa conforme validas cada paso."
        }
      >
        <line x1="20" y1={chartBottom} x2="540" y2={chartBottom} className={sim.svgAxis} />

        {/* Bar 1: EV */}
        <rect
          x="44"
          y={evUnlocked ? evY : chartBottom - 44}
          width="88"
          height={evUnlocked ? evH : 44}
          rx="6"
          className={evUnlocked ? styles.svgBarEv : sim.svgBarPending}
        />
        <text
          x="88"
          y={(evUnlocked ? evY : chartBottom - 44) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {evUnlocked ? `${formatSpanishNumber(bridge.evM, 1)} M€` : "?"}
        </text>
        <text x="88" y="166" textAnchor="middle" className={styles.svgLabel}>
          Enterprise Value
        </text>

        {/* Connector EV -> Debt */}
        {evUnlocked && bridgeUnlocked ? (
          <line x1="132" y1={evY} x2="176" y2={evY} className={styles.svgConnector} />
        ) : null}

        {/* Bar 2: - Gross Debt */}
        <rect
          x="176"
          y={bridgeUnlocked ? debtTopY : chartBottom - 36}
          width="88"
          height={bridgeUnlocked ? debtH : 36}
          rx="6"
          className={bridgeUnlocked ? styles.svgBarDebt : sim.svgBarPending}
        />
        <text
          x="220"
          y={(bridgeUnlocked ? debtTopY : chartBottom - 36) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {bridgeUnlocked ? "−38 M€" : "−Deuda"}
        </text>
        <text x="220" y="166" textAnchor="middle" className={styles.svgLabel}>
          Deuda bruta
        </text>

        {/* Connector Debt -> Cash */}
        {bridgeUnlocked ? (
          <line x1="264" y1={afterDebtY} x2="308" y2={afterDebtY} className={styles.svgConnector} />
        ) : null}

        {/* Bar 3: + Cash */}
        <rect
          x="308"
          y={bridgeUnlocked ? afterCashY : chartBottom - 24}
          width="88"
          height={bridgeUnlocked ? cashH : 24}
          rx="6"
          className={bridgeUnlocked ? styles.svgBarCash : sim.svgBarPending}
        />
        <text
          x="352"
          y={(bridgeUnlocked ? afterCashY : chartBottom - 24) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {bridgeUnlocked ? "+8 M€" : "+Caja"}
        </text>
        <text x="352" y="166" textAnchor="middle" className={styles.svgLabel}>
          Caja
        </text>

        {/* Connector Cash -> Equity */}
        {bridgeUnlocked ? (
          <line x1="396" y1={eqY} x2="432" y2={eqY} className={styles.svgConnector} />
        ) : null}

        {/* Bar 4: Equity Value */}
        <rect
          x="432"
          y={bridgeUnlocked ? eqY : chartBottom - 40}
          width="88"
          height={bridgeUnlocked ? eqH : 40}
          rx="6"
          className={bridgeUnlocked ? styles.svgBarEquity : sim.svgBarPending}
        />
        <text
          x="476"
          y={(bridgeUnlocked ? eqY : chartBottom - 40) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {bridgeUnlocked ? `${formatSpanishNumber(bridge.equityM, 1)} M€` : "?"}
        </text>
        <text x="476" y="166" textAnchor="middle" className={styles.svgLabel}>
          Equity Value
        </text>
      </svg>

      <div className={sim.kpiStrip}>
        <div className={sim.kpi}>
          <span className={sim.kpiLabel}>Enterprise Value</span>
          <span className={sim.kpiVal}>
            {evUnlocked ? `${formatSpanishNumber(bridge.evM, 1)} M€` : "Pendiente"}
          </span>
        </div>
        <div className={sim.kpi}>
          <span className={sim.kpiLabel}>Deuda neta</span>
          <span className={sim.kpiVal}>{bridgeUnlocked ? "30 M€" : "Pendiente"}</span>
        </div>
        <div className={sim.kpi}>
          <span className={sim.kpiLabel}>Equity Value</span>
          <span className={sim.kpiVal}>
            {bridgeUnlocked ? `${formatSpanishNumber(bridge.equityM, 1)} M€` : "Pendiente"}
          </span>
        </div>
        <div className={sim.kpi}>
          <span className={sim.kpiLabel}>Precio por acción</span>
          <span className={`${sim.kpiVal} ${sim.kpiAccent}`}>
            {bridgeUnlocked ? `${formatSpanishNumber(bridge.pricePerShare, 2)} €` : "Pendiente"}
          </span>
        </div>
      </div>
    </div>
  );
}

/** 4-step interactive EV/EBITDA valuation & equity bridge simulator for Ibérica de Componentes S.A. */
type ValuationDraftPayload = {
  ebitdaInput: string;
  ebitdaReason: string | null;
  step1Checked: boolean;
  multipleInput: string;
  rangeChoice: string | null;
  step2Checked: boolean;
  evInput: string;
  evLowInput: string;
  evHighInput: string;
  step3Checked: boolean;
  netDebtInput: string;
  equityInput: string;
  sharePriceInput: string;
  step4Checked: boolean;
  sliderMultiple: number;
};

function validateValuationDraft(raw: unknown): ValuationDraftPayload | null {
  if (!isDraftRecord(raw)) return null;
  return {
    ebitdaInput: readDraftString(raw.ebitdaInput),
    ebitdaReason: readDraftNullableString(raw.ebitdaReason),
    step1Checked: readDraftBoolean(raw.step1Checked),
    multipleInput: readDraftString(raw.multipleInput),
    rangeChoice: readDraftNullableString(raw.rangeChoice),
    step2Checked: readDraftBoolean(raw.step2Checked),
    evInput: readDraftString(raw.evInput),
    evLowInput: readDraftString(raw.evLowInput),
    evHighInput: readDraftString(raw.evHighInput),
    step3Checked: readDraftBoolean(raw.step3Checked),
    netDebtInput: readDraftString(raw.netDebtInput),
    equityInput: readDraftString(raw.equityInput),
    sharePriceInput: readDraftString(raw.sharePriceInput),
    step4Checked: readDraftBoolean(raw.step4Checked),
    sliderMultiple: readDraftNumber(raw.sliderMultiple, 9.0, 7.5, 11.0),
  };
}

export function ValuationSimulator({ initialStep = 0 }: { initialStep?: number } = {}) {
  const uid = useId();
  const [step, setStep] = useState(initialStep);
  const [announcement, setAnnouncement] = useState("");

  // Step 1: EBITDA
  const [ebitdaInput, setEbitdaInput] = useState("");
  const [ebitdaReason, setEbitdaReason] = useState<string | null>(null);
  const [step1Checked, setStep1Checked] = useState(false);

  // Step 2: Comps multiple
  const [multipleInput, setMultipleInput] = useState("");
  const [rangeChoice, setRangeChoice] = useState<string | null>(null);
  const [step2Checked, setStep2Checked] = useState(false);

  // Step 3: Enterprise Value & range
  const [evInput, setEvInput] = useState("");
  const [evLowInput, setEvLowInput] = useState("");
  const [evHighInput, setEvHighInput] = useState("");
  const [step3Checked, setStep3Checked] = useState(false);

  // Step 4: Equity bridge & share price
  const [netDebtInput, setNetDebtInput] = useState("");
  const [equityInput, setEquityInput] = useState("");
  const [sharePriceInput, setSharePriceInput] = useState("");
  const [step4Checked, setStep4Checked] = useState(false);

  // Post-completion interactive multiple slider (7.5x - 11.0x)
  const [sliderMultiple, setSliderMultiple] = useState(9.0);

  const gEbitda: NumericGradeResult | null = step1Checked
    ? gradeNumeric(ebitdaInput, 18, 0.01)
    : null;
  const step1Done = Boolean(gEbitda?.correct && ebitdaReason === "before-interest");

  const gMult: NumericGradeResult | null = step2Checked
    ? gradeNumeric(multipleInput, 9.0, 0.01)
    : null;
  const step2Done = Boolean(gMult?.correct && rangeChoice === "8-10");

  const gEv: NumericGradeResult | null = step3Checked ? gradeNumeric(evInput, 162, 0.01) : null;
  const gEvLow: NumericGradeResult | null = step3Checked
    ? gradeNumeric(evLowInput, 144, 0.01)
    : null;
  const gEvHigh: NumericGradeResult | null = step3Checked
    ? gradeNumeric(evHighInput, 180, 0.01)
    : null;
  const step3Done = Boolean(gEv?.correct && gEvLow?.correct && gEvHigh?.correct);

  const gNetDebt: NumericGradeResult | null = step4Checked
    ? gradeNumeric(netDebtInput, 30, 0.01)
    : null;
  const gEquity: NumericGradeResult | null = step4Checked
    ? gradeNumeric(equityInput, 132, 0.01)
    : null;
  const gSharePrice: NumericGradeResult | null = step4Checked
    ? gradeNumeric(sharePriceInput, 11, 0.01)
    : null;
  const step4Done = Boolean(gNetDebt?.correct && gEquity?.correct && gSharePrice?.correct);

  const completedSteps = [step1Done, step2Done, step3Done, step4Done] as const;
  const isSummaryStep = step === 4;
  const canNext =
    step === 0
      ? step1Done
      : step === 1
        ? step2Done
        : step === 2
          ? step3Done
          : step === 3
            ? step4Done
            : false;

  const activeMultiple = isSummaryStep ? sliderMultiple : 9.0;
  const liveSummaryBridge = computeValuationBridge(18, sliderMultiple, 38, 8, 12);

  const summaryText = [
    "Simulador Banca de inversión: Ibérica de Componentes S.A. (datos ficticios)",
    "- EBITDA anual: 18 M€ (120 M€ × 15 %)",
    "- Mediana comparables EV/EBITDA: 9,0x (rango 8,0x–10,0x)",
    "- EV central: 162 M€ (rango 144–180 M€)",
    "- Deuda neta: 30 M€ (38 M€ deuda bruta − 8 M€ caja)",
    "- Equity Value central: 132 M€, precio indicativo: 11,00 €/acción",
    `- Sensibilidad seleccionada (${formatSpanishNumber(sliderMultiple, 1)}x): EV ${formatSpanishNumber(liveSummaryBridge.evM, 1)} M€, Equity ${formatSpanishNumber(liveSummaryBridge.equityM, 1)} M€, ${formatSpanishNumber(liveSummaryBridge.pricePerShare, 2)} €/acción.`,
  ].join("\n");

  function handleReset() {
    setStep(0);
    setEbitdaInput("");
    setEbitdaReason(null);
    setStep1Checked(false);
    setMultipleInput("");
    setRangeChoice(null);
    setStep2Checked(false);
    setEvInput("");
    setEvLowInput("");
    setEvHighInput("");
    setStep3Checked(false);
    setNetDebtInput("");
    setEquityInput("");
    setSharePriceInput("");
    setStep4Checked(false);
    setSliderMultiple(9.0);
    setAnnouncement("Simulador reiniciado.");
  }

  function submitStep1(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setStep1Checked(true);
    const ok = gradeNumeric(ebitdaInput, 18, 0.01).correct && ebitdaReason === "before-interest";
    setAnnouncement(
      ok
        ? "Paso 1 completado: EBITDA de 18 millones de euros."
        : "Revisa el cálculo de EBITDA o la justificación conceptual.",
    );
  }

  function submitStep2(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setStep2Checked(true);
    const ok = gradeNumeric(multipleInput, 9.0, 0.01).correct && rangeChoice === "8-10";
    setAnnouncement(
      ok
        ? "Paso 2 completado: mediana de comparables 9,0x."
        : "Revisa la mediana EV/EBITDA o el rango del grupo.",
    );
  }

  function submitStep3(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setStep3Checked(true);
    const ok =
      gradeNumeric(evInput, 162, 0.01).correct &&
      gradeNumeric(evLowInput, 144, 0.01).correct &&
      gradeNumeric(evHighInput, 180, 0.01).correct;
    setAnnouncement(
      ok
        ? "Paso 3 completado: Enterprise Value central de 162 millones de euros."
        : "Comprueba el EV central y los extremos del rango.",
    );
  }

  function submitStep4(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setStep4Checked(true);
    const ok =
      gradeNumeric(netDebtInput, 30, 0.01).correct &&
      gradeNumeric(equityInput, 132, 0.01).correct &&
      gradeNumeric(sharePriceInput, 11, 0.01).correct;
    setAnnouncement(
      ok
        ? "Paso 4 completado: Equity Value de 132 millones y 11 euros por acción."
        : "Revisa la deuda neta, el puente a Equity Value o el precio por acción.",
    );
  }

  const draft = useMemo<CaseShellDraftConfig<ValuationDraftPayload>>(
    () => ({
      payload: {
        ebitdaInput,
        ebitdaReason,
        step1Checked,
        multipleInput,
        rangeChoice,
        step2Checked,
        evInput,
        evLowInput,
        evHighInput,
        step3Checked,
        netDebtInput,
        equityInput,
        sharePriceInput,
        step4Checked,
        sliderMultiple,
      },
      hasProgress:
        step > 0 ||
        ebitdaInput.trim().length > 0 ||
        ebitdaReason !== null ||
        step1Checked ||
        multipleInput.trim().length > 0 ||
        rangeChoice !== null ||
        step2Checked ||
        evInput.trim().length > 0 ||
        evLowInput.trim().length > 0 ||
        evHighInput.trim().length > 0 ||
        step3Checked ||
        netDebtInput.trim().length > 0 ||
        equityInput.trim().length > 0 ||
        sharePriceInput.trim().length > 0 ||
        step4Checked ||
        sliderMultiple !== 9.0,
      validatePayload: validateValuationDraft,
      onRestore(restoredStep, p) {
        setStep(restoredStep);
        setEbitdaInput(p.ebitdaInput);
        setEbitdaReason(p.ebitdaReason);
        setStep1Checked(p.step1Checked);
        setMultipleInput(p.multipleInput);
        setRangeChoice(p.rangeChoice);
        setStep2Checked(p.step2Checked);
        setEvInput(p.evInput);
        setEvLowInput(p.evLowInput);
        setEvHighInput(p.evHighInput);
        setStep3Checked(p.step3Checked);
        setNetDebtInput(p.netDebtInput);
        setEquityInput(p.equityInput);
        setSharePriceInput(p.sharePriceInput);
        setStep4Checked(p.step4Checked);
        setSliderMultiple(p.sliderMultiple);
        setAnnouncement("Sesión recuperada.");
      },
    }),
    [
      step,
      ebitdaInput,
      ebitdaReason,
      step1Checked,
      multipleInput,
      rangeChoice,
      step2Checked,
      evInput,
      evLowInput,
      evHighInput,
      step3Checked,
      netDebtInput,
      equityInput,
      sharePriceInput,
      step4Checked,
      sliderMultiple,
    ],
  );

  return (
    <InteractiveCaseShell
      industrySlug="banca-de-inversion"
      draft={draft}
      eyebrow="Simulador interactivo (datos ficticios para practicar)"
      title="Valoración por múltiplos y puente a Equity Value: Ibérica de Componentes S.A."
      subtitle="Completa los cuatro pasos con cálculo mental o papel. El puente visual se actualiza en directo y, al terminar, podrás jugar con la sensibilidad del múltiplo."
      steps={STEPS}
      currentStep={step}
      completedSteps={completedSteps}
      onStepChange={setStep}
      canNext={canNext}
      isSummaryStep={isSummaryStep}
      summaryText={summaryText}
      onReset={handleReset}
      statusAnnouncement={announcement}
      visual={
        <ValuationBridgeSvg
          multiple={activeMultiple}
          evUnlocked={step3Done || isSummaryStep}
          bridgeUnlocked={step4Done || isSummaryStep}
        />
      }
    >
      {step === 0 ? (
        <form className={sim.form} onSubmit={submitStep1} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 1: calcular el EBITDA anual</h4>
            <p className={sim.stepPrompt}>
              Obtén el EBITDA de Ibérica de Componentes S.A. a partir de sus datos operativos y
              confirma por qué es consistente emparejarlo con Enterprise Value.
            </p>
          </div>

          <ul className={sim.facts} aria-label="Datos del paso 1">
            <li className={sim.fact}>
              Ingresos: <strong>120 M€</strong>
            </li>
            <li className={sim.fact}>
              Margen EBITDA: <strong>15 %</strong>
            </li>
            <li className={sim.fact}>
              D&amp;A: <strong>4 M€</strong>
            </li>
          </ul>

          <NumberField
            id={`${uid}-ebitda`}
            label="EBITDA anual"
            unit="M€"
            placeholder="Ej. 18"
            grade={gEbitda}
            hint={{
              good: "Correcto: 120 M€ × 15 % = 18 M€ (D&A no se resta al EBITDA).",
              bad: "No coincide. Multiplica 120 M€ por 15 % (10 % = 12 M€, más la mitad = 6 M€).",
            }}
            value={ebitdaInput}
            onChange={(value) => {
              setEbitdaInput(value);
              setStep1Checked(false);
            }}
          />

          <RadioQuestion
            name={`${uid}-ebitda-reason`}
            legend="¿Por qué usamos EBITDA y no beneficio neto con Enterprise Value?"
            choices={EBITDA_CHOICES}
            checked={step1Checked}
            value={ebitdaReason}
            onChange={(id) => {
              setEbitdaReason(id);
              setStep1Checked(false);
            }}
          />

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 1
          </button>

          {step1Checked ? (
            step1Done ? (
              <VerdictBanner tone="success" title="Paso 1 validado">
                EBITDA = 18 M€. Como el Enterprise Value pertenece a acreedores y accionistas, el
                denominador debe estar antes de intereses (el beneficio neto se empareja con Equity
                Value en el PER).
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Falta ajustar algún dato">
                Asegúrate de introducir 18 M€ y marcar la opción de consistencia entre EV y flujos
                previos a intereses.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 1 ? (
        <form className={sim.form} onSubmit={submitStep2} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 2: múltiplo de comparables</h4>
            <p className={sim.stepPrompt}>
              Calcula el EV/EBITDA de las tres comparables cotizadas y obtén la mediana y el rango.
            </p>
          </div>

          <div
            className={styles.tableWrap}
            tabIndex={0}
            role="region"
            aria-label="Tabla de comparables cotizadas"
          >
            <table className={styles.table}>
              <caption className="sr-only">Comparables cotizadas: EV y EBITDA</caption>
              <thead>
                <tr>
                  <th scope="col">Comparable</th>
                  <th scope="col">EV</th>
                  <th scope="col">EBITDA</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Comparable A</th>
                  <td>160 M€</td>
                  <td>20 M€</td>
                </tr>
                <tr>
                  <th scope="row">Comparable B</th>
                  <td>225 M€</td>
                  <td>25 M€</td>
                </tr>
                <tr>
                  <th scope="row">Comparable C</th>
                  <td>150 M€</td>
                  <td>15 M€</td>
                </tr>
              </tbody>
            </table>
          </div>

          <NumberField
            id={`${uid}-mult`}
            label="Mediana EV/EBITDA del grupo"
            unit="x"
            placeholder="Ej. 9,0"
            grade={gMult}
            hint={{
              good: "Correcto: 160/20 = 8,0x, 225/25 = 9,0x, 150/15 = 10,0x → mediana 9,0x.",
              bad: "Divide el EV entre el EBITDA de cada comparable y toma el valor central.",
            }}
            value={multipleInput}
            onChange={(value) => {
              setMultipleInput(value);
              setStep2Checked(false);
            }}
          />

          <RadioQuestion
            name={`${uid}-range`}
            legend="¿Cuál es el rango completo de múltiplos del grupo?"
            choices={RANGE_CHOICES}
            checked={step2Checked}
            value={rangeChoice}
            onChange={(id) => {
              setRangeChoice(id);
              setStep2Checked(false);
            }}
          />

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 2
          </button>

          {step2Checked ? (
            step2Done ? (
              <VerdictBanner tone="success" title="Paso 2 validado">
                Mediana de 9,0x en un rango de 8,0x a 10,0x. La mediana evita que un comparable
                extremo distorsione la valoración indicativa.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa los múltiplos">
                Calcula EV / EBITDA para A, B y C, ordénalos de menor a mayor y verifica el rango.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 2 ? (
        <form className={sim.form} onSubmit={submitStep3} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 3: estimar el Enterprise Value y su rango</h4>
            <p className={sim.stepPrompt}>
              Aplica la mediana (9,0x) y el rango (8,0x–10,0x) al EBITDA de 18 M€.
            </p>
          </div>

          <div className={sim.fieldGrid}>
            <NumberField
              id={`${uid}-ev-low`}
              label="EV mínimo (8,0x)"
              unit="M€"
              placeholder="Ej. 144"
              grade={gEvLow}
              value={evLowInput}
              onChange={(value) => {
                setEvLowInput(value);
                setStep3Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-ev-mid`}
              label="EV central (9,0x)"
              unit="M€"
              placeholder="Ej. 162"
              grade={gEv}
              value={evInput}
              onChange={(value) => {
                setEvInput(value);
                setStep3Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-ev-high`}
              label="EV máximo (10,0x)"
              unit="M€"
              placeholder="Ej. 180"
              grade={gEvHigh}
              value={evHighInput}
              onChange={(value) => {
                setEvHighInput(value);
                setStep3Checked(false);
              }}
            />
          </div>

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 3
          </button>

          {step3Checked ? (
            step3Done ? (
              <VerdictBanner tone="success" title="Paso 3 validado: EV desbloqueado en el puente">
                EV central de 162 M€ (rango indicativo de 144 M€ a 180 M€). Ahora pasa al puente
                hasta Equity Value.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa las multiplicaciones">
                Multiplica 18 M€ por 8,0x, por 9,0x y por 10,0x. Atajo mental: 18 × 10 = 180; resta
                18 para 9x (162) y otros 18 para 8x (144).
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 3 ? (
        <form className={sim.form} onSubmit={submitStep4} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 4: puente a Equity Value y precio por acción</h4>
            <p className={sim.stepPrompt}>
              Con EV central de 162 M€, deuda financiera bruta de 38 M€, caja de 8 M€ y 12 millones
              de acciones, completa el puente hasta el precio indicativo por acción.
            </p>
          </div>

          <ul className={sim.facts} aria-label="Datos del balance">
            <li className={sim.fact}>
              EV central: <strong>162 M€</strong>
            </li>
            <li className={sim.fact}>
              Deuda bruta: <strong>38 M€</strong>
            </li>
            <li className={sim.fact}>
              Caja: <strong>8 M€</strong>
            </li>
            <li className={sim.fact}>
              Acciones: <strong>12 M</strong>
            </li>
          </ul>

          <div className={sim.fieldGrid}>
            <NumberField
              id={`${uid}-netdebt`}
              label="Deuda neta"
              unit="M€"
              placeholder="Ej. 30"
              grade={gNetDebt}
              value={netDebtInput}
              onChange={(value) => {
                setNetDebtInput(value);
                setStep4Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-equity`}
              label="Equity Value central"
              unit="M€"
              placeholder="Ej. 132"
              grade={gEquity}
              value={equityInput}
              onChange={(value) => {
                setEquityInput(value);
                setStep4Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-price`}
              label="Precio indicativo por acción"
              unit="€/acción"
              placeholder="Ej. 11,00"
              grade={gSharePrice}
              value={sharePriceInput}
              onChange={(value) => {
                setSharePriceInput(value);
                setStep4Checked(false);
              }}
            />
          </div>

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 4
          </button>

          {step4Checked ? (
            step4Done ? (
              <VerdictBanner tone="success" title="Puente completado: listo para sensibilidad">
                Deuda neta = 30 M€ → Equity Value = 132 M€ → 11,00 €/acción (rango 9,50 €–12,50 €).
                Pulsa «Ver resumen» para probar distintos múltiplos en directo.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa el puente EV → Equity">
                Recuerda: Deuda neta = Deuda bruta − Caja (38 − 8). Equity Value = EV − Deuda neta.
                Divide el Equity Value entre 12 millones de acciones.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {isSummaryStep ? (
        <div className={sim.form}>
          <VerdictBanner tone="success" title="Valoración completada">
            Has resuelto la valoración completa de Ibérica de Componentes S.A.: EV central de 162
            M€, Equity Value de 132 M€ y 11,00 €/acción.
          </VerdictBanner>

          <div className={sim.playground}>
            <div className={sim.sliderRow}>
              <div className={sim.sliderHead}>
                <label htmlFor={`${uid}-mult-slider`} className={sim.label}>
                  Sensibilidad del múltiplo EV/EBITDA (7,5x – 11,0x)
                </label>
                <span className={sim.sliderVal}>{formatSpanishNumber(sliderMultiple, 1)}x</span>
              </div>
              <input
                id={`${uid}-mult-slider`}
                className={sim.range}
                type="range"
                min={7.5}
                max={11.0}
                step={0.1}
                value={sliderMultiple}
                onChange={(e) => setSliderMultiple(Number(e.target.value))}
              />
            </div>

            <p className={sim.stepPrompt}>
              Cada +0,5x de múltiplo añade <strong>+9,0 M€</strong> al Enterprise Value y al Equity
              Value (<strong>+0,75 €/acción</strong>), manteniendo la deuda neta constante en 30 M€.
            </p>
          </div>

          <ul className={sim.summaryList}>
            <li>
              <strong>Caso base (9,0x):</strong> EV 162 M€, Equity 132 M€, 11,00 €/acción.
            </li>
            <li>
              <strong>Rango comparables (8,0x–10,0x):</strong> EV 144–180 M€, Equity 114–150 M€,
              9,50–12,50 €/acción.
            </li>
            <li>
              <strong>Regla de entrevista:</strong> en banca siempre se presenta un rango y se
              comprueba la consistencia de numerador y denominador antes de dar un precio objetivo.
            </li>
          </ul>
        </div>
      ) : null}
    </InteractiveCaseShell>
  );
}
