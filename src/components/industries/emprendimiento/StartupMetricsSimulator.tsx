"use client";

import { useId, useState, type FormEvent } from "react";
import {
  InteractiveCaseShell,
  VerdictBanner,
  type SimulatorStepMeta,
} from "@/components/exercises/InteractiveCaseShell";
import {
  computeSeedCapTable,
  formatSpanishNumber,
  gradeNumeric,
  type NumericGradeResult,
} from "@/lib/exercises/simulators";
import styles from "./startup-simulator.module.css";

const STEPS: readonly SimulatorStepMeta[] = [
  { id: "unit", label: "Paso 1: Unit Economics" },
  { id: "runway", label: "Paso 2: Burn y Runway" },
  { id: "multiple", label: "Paso 3: Burn Multiple" },
  { id: "captable", label: "Paso 4: Cap Table Seed" },
  { id: "resumen", label: "Resumen" },
];

const RUNWAY_CHOICES = [
  {
    id: "months-3-4",
    good: true,
    label:
      "Preparar la ronda en los próximos 3-4 meses para lanzarla con al menos 8-9 meses de caja y no negociar con prisas.",
  },
  {
    id: "month-11",
    good: false,
    label: "Esperar al mes 10 u 11 para maximizar la facturación antes de hablar con inversores.",
  },
  {
    id: "never",
    good: false,
    label: "No hace falta planificar calendario: cerrar una ronda Seed en España lleva 2 semanas.",
  },
] as const;

const BURN_MULT_CHOICES = [
  {
    id: "efficient",
    good: true,
    label:
      "Eficiencia sólida en Seed (1,25x < 1,5x–2,0x): cada euro quemado genera casi un euro de ARR recurrente nuevo.",
  },
  {
    id: "unsustainable",
    good: false,
    label: "Muy ineficiente: en fase Seed debería ser superior a 3,0x para demostrar ambición.",
  },
] as const;

function CapTableVisual({
  clipId,
  preMoneyM,
  esopPostPct,
  capUnlocked,
  unitUnlocked,
  runwayUnlocked,
  burnMultUnlocked,
}: {
  clipId: string;
  preMoneyM: number;
  esopPostPct: number;
  capUnlocked: boolean;
  unitUnlocked: boolean;
  runwayUnlocked: boolean;
  burnMultUnlocked: boolean;
}) {
  const cap = computeSeedCapTable(preMoneyM, 1.0, esopPostPct);
  const barW = 520;
  const barX = 10;
  const barY = 10;
  const barH = 40;

  const wA = (cap.cofounderPct / 100) * barW;
  const wB = (cap.cofounderPct / 100) * barW;
  const wEsop = (cap.esopPct / 100) * barW;
  const wInv = Math.max(0, barW - wA - wB - wEsop);

  const xA = barX;
  const xB = xA + wA;
  const xEsop = xB + wB;
  const xInv = xEsop + wEsop;

  return (
    <div className={styles.visualWrap}>
      <div className={styles.visualHead}>
        <h4 className={styles.visualTitle}>
          {capUnlocked
            ? "Cap Table post-Seed (inversión 1,0 M€, ESOP en pre-money)"
            : "Panel en vivo: NubeTaller SaaS S.L."}
        </h4>
        <p className={styles.visualMeta}>
          {capUnlocked
            ? `Post-money ${formatSpanishNumber(cap.postMoneyM, 1)} M€, pre-money efectivo fundadores ${formatSpanishNumber(cap.effectivePreMoneyM, 2)} M€`
            : "Completa los pasos para desbloquear todas las métricas"}
        </p>
      </div>

      {capUnlocked ? (
        <>
          <svg
            className={styles.svg}
            viewBox="0 0 540 60"
            role="img"
            aria-label={`Reparto de capital post-ronda Seed: Cofundador 1 ${formatSpanishNumber(cap.cofounderPct, 1)} %, Cofundador 2 ${formatSpanishNumber(cap.cofounderPct, 1)} %, pool ESOP ${formatSpanishNumber(cap.esopPct, 1)} %, inversores Seed ${formatSpanishNumber(cap.investorPct, 1)} %.`}
          >
            <clipPath id={clipId}>
              <rect x={barX} y={barY} width={barW} height={barH} rx="8" />
            </clipPath>
            <g clipPath={`url(#${clipId})`}>
              <rect x={xA} y={barY} width={wA} height={barH} className={styles.segCofounderA} />
              <rect x={xB} y={barY} width={wB} height={barH} className={styles.segCofounderB} />
              <rect x={xEsop} y={barY} width={wEsop} height={barH} className={styles.segEsop} />
              <rect x={xInv} y={barY} width={wInv} height={barH} className={styles.segInvestor} />
            </g>

            {wA >= 46 ? (
              <text
                x={xA + wA / 2}
                y={barY + 24}
                textAnchor="middle"
                className={styles.segTextLight}
              >
                {formatSpanishNumber(cap.cofounderPct, 1)} %
              </text>
            ) : null}
            {wB >= 46 ? (
              <text
                x={xB + wB / 2}
                y={barY + 24}
                textAnchor="middle"
                className={styles.segTextLight}
              >
                {formatSpanishNumber(cap.cofounderPct, 1)} %
              </text>
            ) : null}
            {wEsop >= 38 ? (
              <text
                x={xEsop + wEsop / 2}
                y={barY + 24}
                textAnchor="middle"
                className={styles.segTextDark}
              >
                {formatSpanishNumber(cap.esopPct, 0)} %
              </text>
            ) : null}
            {wInv >= 44 ? (
              <text
                x={xInv + wInv / 2}
                y={barY + 24}
                textAnchor="middle"
                className={styles.segTextLight}
              >
                {formatSpanishNumber(cap.investorPct, 1)} %
              </text>
            ) : null}
          </svg>

          <ul className={styles.legend}>
            <li className={styles.legendItem}>
              <span className={`${styles.swatch} ${styles.swatchA}`} aria-hidden="true" />
              Cofundador 1: <strong>{formatSpanishNumber(cap.cofounderPct, 1)} %</strong>
            </li>
            <li className={styles.legendItem}>
              <span className={`${styles.swatch} ${styles.swatchB}`} aria-hidden="true" />
              Cofundador 2: <strong>{formatSpanishNumber(cap.cofounderPct, 1)} %</strong>
            </li>
            <li className={styles.legendItem}>
              <span className={`${styles.swatch} ${styles.swatchEsop}`} aria-hidden="true" />
              ESOP: <strong>{formatSpanishNumber(cap.esopPct, 1)} %</strong>
            </li>
            <li className={styles.legendItem}>
              <span className={`${styles.swatch} ${styles.swatchInv}`} aria-hidden="true" />
              Inversores Seed: <strong>{formatSpanishNumber(cap.investorPct, 1)} %</strong>
            </li>
          </ul>
        </>
      ) : null}

      <div className={styles.kpiStrip}>
        <div className={styles.kpi}>
          <span className={styles.kpiLabel}>LTV / CAC</span>
          <span className={styles.kpiVal}>{unitUnlocked ? "4,0x (10 m)" : "Pendiente"}</span>
        </div>
        <div className={styles.kpi}>
          <span className={styles.kpiLabel}>Runway</span>
          <span className={styles.kpiVal}>{runwayUnlocked ? "12 meses" : "Pendiente"}</span>
        </div>
        <div className={styles.kpi}>
          <span className={styles.kpiLabel}>Burn Multiple</span>
          <span className={styles.kpiVal}>{burnMultUnlocked ? "1,25x" : "Pendiente"}</span>
        </div>
        <div className={styles.kpi}>
          <span className={styles.kpiLabel}>Pre-money efectivo</span>
          <span className={`${styles.kpiVal} ${styles.kpiAccent}`}>
            {capUnlocked ? `${formatSpanishNumber(cap.effectivePreMoneyM, 2)} M€` : "Pendiente"}
          </span>
        </div>
      </div>
    </div>
  );
}

/** 4-step interactive SaaS Unit Economics, Runway, Burn Multiple & Seed Cap Table simulator. */
export function StartupMetricsSimulator() {
  const uid = useId();
  const [step, setStep] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  // Step 1: Unit Economics
  const [gmInput, setGmInput] = useState("");
  const [lifeInput, setLifeInput] = useState("");
  const [ltvInput, setLtvInput] = useState("");
  const [ratioInput, setRatioInput] = useState("");
  const [paybackInput, setPaybackInput] = useState("");
  const [s1Checked, setS1Checked] = useState(false);

  // Step 2: Burn & Runway
  const [burnInput, setBurnInput] = useState("");
  const [runwayInput, setRunwayInput] = useState("");
  const [runwayTiming, setRunwayTiming] = useState<string | null>(null);
  const [s2Checked, setS2Checked] = useState(false);

  // Step 3: Burn Multiple
  const [burnMultInput, setBurnMultInput] = useState("");
  const [burnMultChoice, setBurnMultChoice] = useState<string | null>(null);
  const [s3Checked, setS3Checked] = useState(false);

  // Step 4: Cap Table
  const [postMoneyInput, setPostMoneyInput] = useState("");
  const [invPctInput, setInvPctInput] = useState("");
  const [esopPctInput, setEsopPctInput] = useState("");
  const [cofounderPctInput, setCofounderPctInput] = useState("");
  const [s4Checked, setS4Checked] = useState(false);

  // Interactive sliders in Resumen
  const [preMoneyM, setPreMoneyM] = useState(4.0);
  const [esopPostPct, setEsopPostPct] = useState(10);

  const gGm: NumericGradeResult | null = s1Checked ? gradeNumeric(gmInput, 120, 0.01) : null;
  const gLife: NumericGradeResult | null = s1Checked ? gradeNumeric(lifeInput, 40, 0.01) : null;
  const gLtv: NumericGradeResult | null = s1Checked ? gradeNumeric(ltvInput, 4800, 0.01) : null;
  const gRatio: NumericGradeResult | null = s1Checked ? gradeNumeric(ratioInput, 4, 0.01) : null;
  const gPayback: NumericGradeResult | null = s1Checked
    ? gradeNumeric(paybackInput, 10, 0.01)
    : null;
  const s1Done = Boolean(
    gGm?.correct && gLife?.correct && gLtv?.correct && gRatio?.correct && gPayback?.correct,
  );

  const gBurn: NumericGradeResult | null = s2Checked ? gradeNumeric(burnInput, 35000, 0.01) : null;
  const gRunway: NumericGradeResult | null = s2Checked ? gradeNumeric(runwayInput, 12, 0.01) : null;
  const s2Done = Boolean(gBurn?.correct && gRunway?.correct && runwayTiming === "months-3-4");

  const gBurnMult: NumericGradeResult | null = s3Checked
    ? gradeNumeric(burnMultInput, 1.25, 0.02)
    : null;
  const s3Done = Boolean(gBurnMult?.correct && burnMultChoice === "efficient");

  const gPost: NumericGradeResult | null = s4Checked ? gradeNumeric(postMoneyInput, 5, 0.01) : null;
  const gInv: NumericGradeResult | null = s4Checked ? gradeNumeric(invPctInput, 20, 0.01) : null;
  const gEsop: NumericGradeResult | null = s4Checked ? gradeNumeric(esopPctInput, 10, 0.01) : null;
  const gCof: NumericGradeResult | null = s4Checked
    ? gradeNumeric(cofounderPctInput, 35, 0.01)
    : null;
  const s4Done = Boolean(gPost?.correct && gInv?.correct && gEsop?.correct && gCof?.correct);

  const completedSteps = [s1Done, s2Done, s3Done, s4Done] as const;
  const isSummaryStep = step === 4;
  const canNext =
    step === 0 ? s1Done : step === 1 ? s2Done : step === 2 ? s3Done : step === 3 ? s4Done : false;

  const liveCap = computeSeedCapTable(preMoneyM, 1.0, esopPostPct);

  const summaryText = [
    "Simulador Emprendimiento: NubeTaller SaaS S.L. (datos ficticios)",
    "- Unit Economics: Margen bruto 120 €/mes, Vida media 40 m, LTV 4.800 €, LTV/CAC 4,0x, Payback 10 m",
    "- Caja: Net Burn 35.000 €/mes, Runway conservador 12 meses",
    "- Eficiencia: Burn Multiple 1,25x (105.000 € / 84.000 € nuevo ARR neto)",
    "- Cap Table base (4,0 M€ pre-money, 1,0 M€ Seed, 10 % ESOP): Post-money 5,0 M€, Inversores 20 %, ESOP 10 %, 35 % cada cofundador",
    `- Simulación actual (${formatSpanishNumber(preMoneyM, 1)} M€ pre-money, ${formatSpanishNumber(esopPostPct, 0)} % ESOP): Post-money ${formatSpanishNumber(liveCap.postMoneyM, 1)} M€, cada cofundador ${formatSpanishNumber(liveCap.cofounderPct, 1)} %, pre-money efectivo ${formatSpanishNumber(liveCap.effectivePreMoneyM, 2)} M€.`,
  ].join("\n");

  function handleReset() {
    setStep(0);
    setGmInput("");
    setLifeInput("");
    setLtvInput("");
    setRatioInput("");
    setPaybackInput("");
    setS1Checked(false);
    setBurnInput("");
    setRunwayInput("");
    setRunwayTiming(null);
    setS2Checked(false);
    setBurnMultInput("");
    setBurnMultChoice(null);
    setS3Checked(false);
    setPostMoneyInput("");
    setInvPctInput("");
    setEsopPctInput("");
    setCofounderPctInput("");
    setS4Checked(false);
    setPreMoneyM(4.0);
    setEsopPostPct(10);
    setAnnouncement("Simulador de emprendimiento reiniciado.");
  }

  function submitStep1(e: FormEvent) {
    e.preventDefault();
    setS1Checked(true);
    const ok =
      gradeNumeric(gmInput, 120, 0.01).correct &&
      gradeNumeric(lifeInput, 40, 0.01).correct &&
      gradeNumeric(ltvInput, 4800, 0.01).correct &&
      gradeNumeric(ratioInput, 4, 0.01).correct &&
      gradeNumeric(paybackInput, 10, 0.01).correct;
    setAnnouncement(
      ok
        ? "Paso 1 validado: LTV de 4.800 euros, LTV/CAC 4,0x y Payback 10 meses."
        : "Revisa alguna métrica de Unit Economics.",
    );
  }

  function submitStep2(e: FormEvent) {
    e.preventDefault();
    setS2Checked(true);
    const ok =
      gradeNumeric(burnInput, 35000, 0.01).correct &&
      gradeNumeric(runwayInput, 12, 0.01).correct &&
      runwayTiming === "months-3-4";
    setAnnouncement(
      ok
        ? "Paso 2 validado: Net Burn de 35.000 euros al mes y 12 meses de runway."
        : "Revisa el Net Burn, el runway o el calendario de ronda.",
    );
  }

  function submitStep3(e: FormEvent) {
    e.preventDefault();
    setS3Checked(true);
    const ok = gradeNumeric(burnMultInput, 1.25, 0.02).correct && burnMultChoice === "efficient";
    setAnnouncement(
      ok
        ? "Paso 3 validado: Burn Multiple de 1,25x."
        : "Revisa el cálculo del Burn Multiple o su lectura inversora.",
    );
  }

  function submitStep4(e: FormEvent) {
    e.preventDefault();
    setS4Checked(true);
    const ok =
      gradeNumeric(postMoneyInput, 5, 0.01).correct &&
      gradeNumeric(invPctInput, 20, 0.01).correct &&
      gradeNumeric(esopPctInput, 10, 0.01).correct &&
      gradeNumeric(cofounderPctInput, 35, 0.01).correct;
    setAnnouncement(
      ok
        ? "Paso 4 validado: Cap Table post-Seed completo."
        : "Revisa la valoración post-money o los porcentajes del Cap Table.",
    );
  }

  return (
    <InteractiveCaseShell
      industrySlug="emprendimiento"
      eyebrow="Simulador interactivo (datos ficticios para practicar)"
      title="Unit Economics, Runway y Cap Table Seed: NubeTaller SaaS S.L."
      subtitle="Practica las cuatro métricas que pregunta cualquier inversor Seed en España y explora al final cómo el pre-money y el ESOP diluyen tu participación."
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
        <CapTableVisual
          clipId={`${uid}-cap-clip`}
          preMoneyM={isSummaryStep ? preMoneyM : 4.0}
          esopPostPct={isSummaryStep ? esopPostPct : 10}
          capUnlocked={s4Done || isSummaryStep}
          unitUnlocked={s1Done || isSummaryStep}
          runwayUnlocked={s2Done || isSummaryStep}
          burnMultUnlocked={s3Done || isSummaryStep}
        />
      }
    >
      {step === 0 ? (
        <form className={styles.form} onSubmit={submitStep1} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 1: Unit Economics sobre margen bruto</h4>
            <p className={styles.stepPrompt}>
              Calcula el margen bruto por cliente, la vida media, el LTV, el ratio LTV/CAC y los
              meses de Payback.
            </p>
          </div>

          <ul className={styles.facts} aria-label="Datos SaaS">
            <li className={styles.fact}>
              ARPU: <strong>150 €/mes</strong>
            </li>
            <li className={styles.fact}>
              Margen bruto: <strong>80 %</strong>
            </li>
            <li className={styles.fact}>
              Churn mensual: <strong>2,5 %</strong>
            </li>
            <li className={styles.fact}>
              CAC: <strong>1.200 €</strong>
            </li>
          </ul>

          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label htmlFor={`${uid}-gm`} className={styles.label}>
                Margen bruto / cliente
              </label>
              <div
                className={styles.inputWrap}
                data-state={gGm ? (gGm.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-gm`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 120"
                  value={gmInput}
                  onChange={(e) => {
                    setGmInput(e.target.value);
                    setS1Checked(false);
                  }}
                />
                <span className={styles.unit}>€/mes</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-life`} className={styles.label}>
                Vida media estimada
              </label>
              <div
                className={styles.inputWrap}
                data-state={gLife ? (gLife.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-life`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 40"
                  value={lifeInput}
                  onChange={(e) => {
                    setLifeInput(e.target.value);
                    setS1Checked(false);
                  }}
                />
                <span className={styles.unit}>meses</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-ltv`} className={styles.label}>
                LTV (margen bruto)
              </label>
              <div
                className={styles.inputWrap}
                data-state={gLtv ? (gLtv.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-ltv`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 4.800"
                  value={ltvInput}
                  onChange={(e) => {
                    setLtvInput(e.target.value);
                    setS1Checked(false);
                  }}
                />
                <span className={styles.unit}>€</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-ratio`} className={styles.label}>
                Ratio LTV / CAC
              </label>
              <div
                className={styles.inputWrap}
                data-state={gRatio ? (gRatio.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-ratio`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 4,0"
                  value={ratioInput}
                  onChange={(e) => {
                    setRatioInput(e.target.value);
                    setS1Checked(false);
                  }}
                />
                <span className={styles.unit}>x</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-payback`} className={styles.label}>
                CAC Payback
              </label>
              <div
                className={styles.inputWrap}
                data-state={gPayback ? (gPayback.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-payback`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 10"
                  value={paybackInput}
                  onChange={(e) => {
                    setPaybackInput(e.target.value);
                    setS1Checked(false);
                  }}
                />
                <span className={styles.unit}>meses</span>
              </div>
            </div>
          </div>

          <button type="submit" className={styles.checkBtn}>
            Comprobar paso 1
          </button>

          {s1Checked ? (
            s1Done ? (
              <VerdictBanner tone="success" title="Paso 1 validado">
                Margen bruto 120 €/mes, vida media 40 meses, LTV 4.800 €, LTV/CAC 4,0x (≥ 3x) y
                Payback 10 meses (&lt; 12 m). Economía unitaria sana para escalar ventas.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa las fórmulas de Unit Economics">
                Margen bruto = 150 × 80 %. Vida media = 1 / 0,025. LTV = Margen × Vida media.
                Payback = CAC / Margen bruto mensual.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 1 ? (
        <form className={styles.form} onSubmit={submitStep2} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 2: Net Burn mensual y Runway</h4>
            <p className={styles.stepPrompt}>
              Con 30.000 €/mes de MRR, 65.000 €/mes de gastos y 420.000 € en caja, calcula tu
              colchón real y cuándo lanzarías la ronda.
            </p>
          </div>

          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label htmlFor={`${uid}-burn`} className={styles.label}>
                Net Burn mensual
              </label>
              <div
                className={styles.inputWrap}
                data-state={gBurn ? (gBurn.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-burn`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 35.000"
                  value={burnInput}
                  onChange={(e) => {
                    setBurnInput(e.target.value);
                    setS2Checked(false);
                  }}
                />
                <span className={styles.unit}>€/mes</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-runway`} className={styles.label}>
                Runway conservador
              </label>
              <div
                className={styles.inputWrap}
                data-state={gRunway ? (gRunway.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-runway`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 12"
                  value={runwayInput}
                  onChange={(e) => {
                    setRunwayInput(e.target.value);
                    setS2Checked(false);
                  }}
                />
                <span className={styles.unit}>meses</span>
              </div>
            </div>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>¿Cuándo empezarías a preparar la ronda Seed?</legend>
            {RUNWAY_CHOICES.map((c) => {
              const selected = runwayTiming === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s2Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-runway-choice`}
                    checked={selected}
                    onChange={() => {
                      setRunwayTiming(c.id);
                      setS2Checked(false);
                    }}
                  />
                  <span>{c.label}</span>
                </label>
              );
            })}
          </fieldset>

          <button type="submit" className={styles.checkBtn}>
            Comprobar paso 2
          </button>

          {s2Checked ? (
            s2Done ? (
              <VerdictBanner tone="success" title="Paso 2 validado">
                Net Burn = 35.000 €/mes y Runway = 12 meses. Empezar a preparar la ronda con 8-9
                meses de caja por delante evita negociar sin margen.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa caja y calendario">
                Net Burn = 65.000 − 30.000 = 35.000 €/mes. Runway = 420.000 / 35.000 = 12 meses.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 2 ? (
        <form className={styles.form} onSubmit={submitStep3} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 3: Burn Multiple trimestral</h4>
            <p className={styles.stepPrompt}>
              En el último trimestre quemaste 105.000 € netos y añadiste 7.000 € de nuevo MRR neto
              (84.000 € de nuevo ARR neto). Calcula el Burn Multiple e interprétalo.
            </p>
          </div>

          <div className={styles.field}>
            <label htmlFor={`${uid}-bm`} className={styles.label}>
              Burn Multiple
            </label>
            <div
              className={styles.inputWrap}
              data-state={gBurnMult ? (gBurnMult.correct ? "good" : "bad") : undefined}
            >
              <input
                id={`${uid}-bm`}
                className={styles.input}
                inputMode="decimal"
                autoComplete="off"
                placeholder="Ej. 1,25"
                value={burnMultInput}
                onChange={(e) => {
                  setBurnMultInput(e.target.value);
                  setS3Checked(false);
                }}
              />
              <span className={styles.unit}>x</span>
            </div>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>¿Cómo leería un fondo Seed este Burn Multiple?</legend>
            {BURN_MULT_CHOICES.map((c) => {
              const selected = burnMultChoice === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s3Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-bm-choice`}
                    checked={selected}
                    onChange={() => {
                      setBurnMultChoice(c.id);
                      setS3Checked(false);
                    }}
                  />
                  <span>{c.label}</span>
                </label>
              );
            })}
          </fieldset>

          <button type="submit" className={styles.checkBtn}>
            Comprobar paso 3
          </button>

          {s3Checked ? (
            s3Done ? (
              <VerdictBanner tone="success" title="Paso 3 validado">
                Burn Multiple = 105.000 / 84.000 = 1,25x. Disciplina de capital muy sólida para una
                ronda Seed.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa el Burn Multiple">
                Divide el Net Burn trimestral (105.000 €) entre el nuevo ARR neto (7.000 × 12 =
                84.000 €).
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 3 ? (
        <form className={styles.form} onSubmit={submitStep4} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 4: Cap Table Seed con ESOP en pre-money</h4>
            <p className={styles.stepPrompt}>
              Dos cofundadores al 50 % reciben 1,0 M€ a 4,0 M€ pre-money con un ESOP del 10 %
              post-money a cargo del pre-money. Calcula el reparto final.
            </p>
          </div>

          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label htmlFor={`${uid}-post`} className={styles.label}>
                Valoración post-money
              </label>
              <div
                className={styles.inputWrap}
                data-state={gPost ? (gPost.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-post`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 5,0"
                  value={postMoneyInput}
                  onChange={(e) => {
                    setPostMoneyInput(e.target.value);
                    setS4Checked(false);
                  }}
                />
                <span className={styles.unit}>M€</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-inv`} className={styles.label}>
                Inversores Seed
              </label>
              <div
                className={styles.inputWrap}
                data-state={gInv ? (gInv.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-inv`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 20"
                  value={invPctInput}
                  onChange={(e) => {
                    setInvPctInput(e.target.value);
                    setS4Checked(false);
                  }}
                />
                <span className={styles.unit}>%</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-esop`} className={styles.label}>
                Pool de empleados (ESOP)
              </label>
              <div
                className={styles.inputWrap}
                data-state={gEsop ? (gEsop.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-esop`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 10"
                  value={esopPctInput}
                  onChange={(e) => {
                    setEsopPctInput(e.target.value);
                    setS4Checked(false);
                  }}
                />
                <span className={styles.unit}>%</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-cof`} className={styles.label}>
                Cada cofundador
              </label>
              <div
                className={styles.inputWrap}
                data-state={gCof ? (gCof.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-cof`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 35"
                  value={cofounderPctInput}
                  onChange={(e) => {
                    setCofounderPctInput(e.target.value);
                    setS4Checked(false);
                  }}
                />
                <span className={styles.unit}>%</span>
              </div>
            </div>
          </div>

          <button type="submit" className={styles.checkBtn}>
            Comprobar paso 4
          </button>

          {s4Checked ? (
            s4Done ? (
              <VerdictBanner tone="success" title="Paso 4 validado: Cap Table desbloqueado">
                Post-money 5,0 M€, Inversores 20 %, ESOP 10 %, Cofundadores 70 % (35 % cada uno).
                Pulsa «Ver resumen» para simular distintos pre-money y tamaños de ESOP.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa la dilución">
                Post-money = 4 + 1 = 5 M€. Inversores = 1 / 5 = 20 %. Si el ESOP es 10 % post-money,
                los dos cofundadores se reparten el 70 % restante (35 % cada uno).
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {isSummaryStep ? (
        <div className={styles.form}>
          <VerdictBanner tone="success" title="Diagnóstico Seed completado">
            Con el term sheet seleccionado ({formatSpanishNumber(preMoneyM, 1)} M€ pre-money,{" "}
            {formatSpanishNumber(esopPostPct, 0)} % ESOP e inversión de 1,0 M€), cada cofundador
            conserva un <strong>{formatSpanishNumber(liveCap.cofounderPct, 1)} %</strong> y la
            valoración efectiva de vuestro negocio previo es{" "}
            <strong>{formatSpanishNumber(liveCap.effectivePreMoneyM, 2)} M€</strong>.
          </VerdictBanner>

          <div className={styles.playground}>
            <div className={styles.sliderGrid}>
              <div className={styles.sliderRow}>
                <div className={styles.sliderHead}>
                  <label htmlFor={`${uid}-premoney`} className={styles.label}>
                    Valoración Pre-money (2,5 – 8,0 M€)
                  </label>
                  <span className={styles.sliderVal}>{formatSpanishNumber(preMoneyM, 1)} M€</span>
                </div>
                <input
                  id={`${uid}-premoney`}
                  className={styles.range}
                  type="range"
                  min={2.5}
                  max={8.0}
                  step={0.5}
                  value={preMoneyM}
                  onChange={(e) => setPreMoneyM(Number(e.target.value))}
                />
              </div>

              <div className={styles.sliderRow}>
                <div className={styles.sliderHead}>
                  <label htmlFor={`${uid}-esop-slider`} className={styles.label}>
                    Pool ESOP post-money (5 % – 20 %)
                  </label>
                  <span className={styles.sliderVal}>{formatSpanishNumber(esopPostPct, 0)} %</span>
                </div>
                <input
                  id={`${uid}-esop-slider`}
                  className={styles.range}
                  type="range"
                  min={5}
                  max={20}
                  step={1}
                  value={esopPostPct}
                  onChange={(e) => setEsopPostPct(Number(e.target.value))}
                />
              </div>
            </div>
            <p className={styles.stepPrompt}>
              Al crearse el ESOP dentro del pre-money, cada punto extra de pool reduce directamente
              la participación de los fundadores sin diluir al inversor entrante.
            </p>
          </div>
        </div>
      ) : null}
    </InteractiveCaseShell>
  );
}
