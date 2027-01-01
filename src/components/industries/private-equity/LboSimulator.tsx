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
  computeLboSensitivity,
  formatSpanishNumber,
  gradeNumeric,
  type NumericGradeResult,
} from "@/lib/exercises/simulators";
import { NumberField, RadioQuestion } from "@/components/exercises/SimulatorFields";
import sim from "@/components/exercises/simulator.module.css";
import styles from "./lbo-simulator.module.css";

const STEPS: readonly SimulatorStepMeta[] = [
  { id: "entry", label: "Paso 1: Entrada" },
  { id: "exit", label: "Paso 2: Caja y Salida" },
  { id: "waterfall", label: "Paso 3: MOIC y Waterfall" },
  { id: "downside", label: "Paso 4: Downside 6,5x" },
  { id: "resumen", label: "Resumen" },
];

const COMMITTEE_CHOICES = [
  {
    id: "dd-margins",
    good: true,
    label:
      "Avanzar con cautela: incluso a 6,5x supera 2,0x (2,09x), pero auditar en due diligence la recurrencia de clientes y la sensibilidad del margen EBITDA a energía y materias primas.",
  },
  {
    id: "reject-now",
    good: false,
    label:
      "Descartar de inmediato: cualquier contracción de múltiplo por debajo de 8,0x hace inviable la operación.",
  },
  {
    id: "more-debt",
    good: false,
    label:
      "Subir el apalancamiento inicial a 6,5x EBITDA para forzar un MOIC de 4,0x sin revisar el riesgo operativo.",
  },
] as const;

function LboWaterfallSvg({
  exitMultiple,
  cashSweepPct,
  unlocked,
}: {
  exitMultiple: number;
  cashSweepPct: number;
  unlocked: boolean;
}) {
  const res = computeLboSensitivity(exitMultiple, cashSweepPct);
  const maxVal = 310;
  const chartBottom = 150;
  const chartTop = 26;
  const scale = (chartBottom - chartTop) / maxVal;

  const entryH = 80 * scale;
  const entryY = chartBottom - entryH;

  const growthH = res.growthValueM * scale;
  const growthY = entryY - growthH;

  const delevH = Math.max(4, res.deleveragingValueM * scale);
  const delevY = growthY - delevH;

  const multAbsH = Math.max(4, Math.abs(res.multipleValueM) * scale);
  const multY = res.multipleValueM >= 0 ? delevY - multAbsH : delevY;

  const exitH = Math.max(8, Math.max(0, res.exitEquityM) * scale);
  const exitY = chartBottom - exitH;

  const multClass = !unlocked
    ? sim.svgBarPending
    : res.multipleValueM > 0
      ? styles.svgBarMultPos
      : res.multipleValueM < 0
        ? styles.svgBarMultNeg
        : styles.svgBarMultZero;

  const fmtSigned = (n: number) =>
    n > 0 ? `+${formatSpanishNumber(n, 0)}` : `${formatSpanishNumber(n, 0)}`;

  return (
    <div className={sim.visualWrap}>
      <div className={sim.visualHead}>
        <h4 className={sim.visualTitle}>Returns Waterfall: creación de valor en 5 años</h4>
        <p className={sim.visualMeta}>
          Salida {formatSpanishNumber(exitMultiple, 1)}x, Cash Sweep{" "}
          {formatSpanishNumber(cashSweepPct, 0)} %
        </p>
      </div>

      <svg
        className={sim.svg}
        viewBox="0 0 580 184"
        role="img"
        aria-label={
          unlocked
            ? `Cascada de retornos LBO: Equity inicial 80 M€, crecimiento EBITDA +${formatSpanishNumber(res.growthValueM, 0)} M€, desapalancamiento +${formatSpanishNumber(res.deleveragingValueM, 0)} M€, efecto múltiplo ${fmtSigned(res.multipleValueM)} M€, Equity de salida ${formatSpanishNumber(res.exitEquityM, 1)} M€ (${formatSpanishNumber(res.moic, 2)}x MOIC, ${formatSpanishNumber(res.irrPct, 1)} % TIR).`
            : "Cascada de retornos LBO de Iberia Envases Industriales S.L. que se activa conforme resuelves los pasos."
        }
      >
        <line x1="16" y1={chartBottom} x2="564" y2={chartBottom} className={sim.svgAxis} />

        {/* 1. Entry Equity */}
        <rect
          x="28"
          y={unlocked ? entryY : chartBottom - 38}
          width="82"
          height={unlocked ? entryH : 38}
          rx="5"
          className={unlocked ? styles.svgBarBase : sim.svgBarPending}
        />
        <text
          x="69"
          y={(unlocked ? entryY : chartBottom - 38) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {unlocked ? "80 M€" : "?"}
        </text>
        <text x="69" y="168" textAnchor="middle" className={styles.svgLabel}>
          Equity inicial
        </text>

        {/* 2. EBITDA Growth */}
        <rect
          x="138"
          y={unlocked ? growthY : chartBottom - 34}
          width="82"
          height={unlocked ? growthH : 34}
          rx="5"
          className={unlocked ? styles.svgBarGrowth : sim.svgBarPending}
        />
        <text
          x="179"
          y={(unlocked ? growthY : chartBottom - 34) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {unlocked ? `+${formatSpanishNumber(res.growthValueM, 0)} M€` : "+EBITDA"}
        </text>
        <text x="179" y="168" textAnchor="middle" className={styles.svgLabel}>
          Crec. EBITDA
        </text>

        {/* 3. Deleveraging */}
        <rect
          x="248"
          y={unlocked ? delevY : chartBottom - 28}
          width="82"
          height={unlocked ? delevH : 28}
          rx="5"
          className={unlocked ? styles.svgBarDelev : sim.svgBarPending}
        />
        <text
          x="289"
          y={(unlocked ? delevY : chartBottom - 28) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {unlocked ? `+${formatSpanishNumber(res.deleveragingValueM, 1)} M€` : "+Caja"}
        </text>
        <text x="289" y="168" textAnchor="middle" className={styles.svgLabel}>
          Desapalanc.
        </text>

        {/* 4. Multiple */}
        <rect
          x="358"
          y={unlocked ? multY : chartBottom - 16}
          width="82"
          height={unlocked ? multAbsH : 16}
          rx="5"
          className={multClass}
        />
        <text
          x="399"
          y={(unlocked ? multY : chartBottom - 16) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {unlocked ? `${fmtSigned(res.multipleValueM)} M€` : "±Múltiplo"}
        </text>
        <text x="399" y="168" textAnchor="middle" className={styles.svgLabel}>
          Efecto múltiplo
        </text>

        {/* 5. Exit Equity */}
        <rect
          x="468"
          y={unlocked ? exitY : chartBottom - 54}
          width="82"
          height={unlocked ? exitH : 54}
          rx="5"
          className={unlocked ? styles.svgBarBase : sim.svgBarPending}
        />
        <text
          x="509"
          y={(unlocked ? exitY : chartBottom - 54) - 8}
          textAnchor="middle"
          className={styles.svgValue}
        >
          {unlocked ? `${formatSpanishNumber(res.exitEquityM, 1)} M€` : "?"}
        </text>
        <text x="509" y="168" textAnchor="middle" className={styles.svgLabel}>
          Equity salida
        </text>
      </svg>

      <div className={sim.kpiStrip}>
        <div className={sim.kpi}>
          <span className={sim.kpiLabel}>Equity salida</span>
          <span className={sim.kpiVal}>
            {unlocked ? `${formatSpanishNumber(res.exitEquityM, 1)} M€` : "Pendiente"}
          </span>
        </div>
        <div className={sim.kpi}>
          <span className={sim.kpiLabel}>Deuda Año 5</span>
          <span className={sim.kpiVal}>
            {unlocked ? `${formatSpanishNumber(res.exitDebtM, 1)} M€` : "Pendiente"}
          </span>
        </div>
        <div className={sim.kpi}>
          <span className={sim.kpiLabel}>MOIC</span>
          <span
            className={`${sim.kpiVal} ${unlocked ? (res.moic >= 2 ? styles.kpiGood : styles.kpiWarn) : ""}`}
          >
            {unlocked ? `${formatSpanishNumber(res.moic, 2)}x` : "Pendiente"}
          </span>
        </div>
        <div className={sim.kpi}>
          <span className={sim.kpiLabel}>TIR (5 años)</span>
          <span
            className={`${sim.kpiVal} ${unlocked ? (res.irrPct >= 15 ? styles.kpiGood : styles.kpiWarn) : ""}`}
          >
            {unlocked ? `${formatSpanishNumber(res.irrPct, 1)} %` : "Pendiente"}
          </span>
        </div>
      </div>
    </div>
  );
}

type LboDraftPayload = {
  entryEv: string;
  entryDebt: string;
  entryEquity: string;
  s1Checked: boolean;
  sweepInput: string;
  exitDebtInput: string;
  exitEquityInput: string;
  s2Checked: boolean;
  moicInput: string;
  irrInput: string;
  growthInput: string;
  delevInput: string;
  multInput: string;
  s3Checked: boolean;
  downEqInput: string;
  downMoicInput: string;
  committeeChoice: string | null;
  s4Checked: boolean;
  exitMultiple: number;
  cashSweepPct: number;
};

function validateLboDraft(raw: unknown): LboDraftPayload | null {
  if (!isDraftRecord(raw)) return null;
  return {
    entryEv: readDraftString(raw.entryEv),
    entryDebt: readDraftString(raw.entryDebt),
    entryEquity: readDraftString(raw.entryEquity),
    s1Checked: readDraftBoolean(raw.s1Checked),
    sweepInput: readDraftString(raw.sweepInput),
    exitDebtInput: readDraftString(raw.exitDebtInput),
    exitEquityInput: readDraftString(raw.exitEquityInput),
    s2Checked: readDraftBoolean(raw.s2Checked),
    moicInput: readDraftString(raw.moicInput),
    irrInput: readDraftString(raw.irrInput),
    growthInput: readDraftString(raw.growthInput),
    delevInput: readDraftString(raw.delevInput),
    multInput: readDraftString(raw.multInput),
    s3Checked: readDraftBoolean(raw.s3Checked),
    downEqInput: readDraftString(raw.downEqInput),
    downMoicInput: readDraftString(raw.downMoicInput),
    committeeChoice: readDraftNullableString(raw.committeeChoice),
    s4Checked: readDraftBoolean(raw.s4Checked),
    exitMultiple: readDraftNumber(raw.exitMultiple, 8.0, 5.0, 12.0),
    cashSweepPct: readDraftNumber(raw.cashSweepPct, 40, 0, 100),
  };
}

/** 4-step interactive Paper LBO simulator + live Exit Multiple / Cash Sweep sensitivity playground. */
export function LboSimulator() {
  const uid = useId();
  const [step, setStep] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  // Step 1: Entry
  const [entryEv, setEntryEv] = useState("");
  const [entryDebt, setEntryDebt] = useState("");
  const [entryEquity, setEntryEquity] = useState("");
  const [s1Checked, setS1Checked] = useState(false);

  // Step 2: Cash sweep & exit
  const [sweepInput, setSweepInput] = useState("");
  const [exitDebtInput, setExitDebtInput] = useState("");
  const [exitEquityInput, setExitEquityInput] = useState("");
  const [s2Checked, setS2Checked] = useState(false);

  // Step 3: MOIC, IRR, Waterfall
  const [moicInput, setMoicInput] = useState("");
  const [irrInput, setIrrInput] = useState("");
  const [growthInput, setGrowthInput] = useState("");
  const [delevInput, setDelevInput] = useState("");
  const [multInput, setMultInput] = useState("");
  const [s3Checked, setS3Checked] = useState(false);

  // Step 4: Downside 6.5x
  const [downEqInput, setDownEqInput] = useState("");
  const [downMoicInput, setDownMoicInput] = useState("");
  const [committeeChoice, setCommitteeChoice] = useState<string | null>(null);
  const [s4Checked, setS4Checked] = useState(false);

  // Interactive sensitivity sliders in Resumen
  const [exitMultiple, setExitMultiple] = useState(8.0);
  const [cashSweepPct, setCashSweepPct] = useState(40);

  const gEntryEv: NumericGradeResult | null = s1Checked ? gradeNumeric(entryEv, 160, 0.01) : null;
  const gEntryDebt: NumericGradeResult | null = s1Checked
    ? gradeNumeric(entryDebt, 80, 0.01)
    : null;
  const gEntryEq: NumericGradeResult | null = s1Checked
    ? gradeNumeric(entryEquity, 80, 0.01)
    : null;
  const s1Done = Boolean(gEntryEv?.correct && gEntryDebt?.correct && gEntryEq?.correct);

  const gSweep: NumericGradeResult | null = s2Checked ? gradeNumeric(sweepInput, 52, 0.01) : null;
  const gExitDebt: NumericGradeResult | null = s2Checked
    ? gradeNumeric(exitDebtInput, 28, 0.01)
    : null;
  const gExitEq: NumericGradeResult | null = s2Checked
    ? gradeNumeric(exitEquityInput, 212, 0.01)
    : null;
  const s2Done = Boolean(gSweep?.correct && gExitDebt?.correct && gExitEq?.correct);

  const gMoic: NumericGradeResult | null = s3Checked ? gradeNumeric(moicInput, 2.65, 0.02) : null;
  const gIrr: NumericGradeResult | null = s3Checked ? gradeNumeric(irrInput, 21.5, 0.05) : null;
  const gGrowth: NumericGradeResult | null = s3Checked ? gradeNumeric(growthInput, 80, 0.01) : null;
  const gDelev: NumericGradeResult | null = s3Checked ? gradeNumeric(delevInput, 52, 0.01) : null;
  const gMult: NumericGradeResult | null = s3Checked ? gradeNumeric(multInput, 0, 0.05) : null;
  const s3Done = Boolean(
    gMoic?.correct && gIrr?.correct && gGrowth?.correct && gDelev?.correct && gMult?.correct,
  );

  const gDownEq: NumericGradeResult | null = s4Checked
    ? gradeNumeric(downEqInput, 167, 0.01)
    : null;
  const gDownMoic: NumericGradeResult | null = s4Checked
    ? gradeNumeric(downMoicInput, 2.09, 0.02)
    : null;
  const s4Done = Boolean(
    gDownEq?.correct && gDownMoic?.correct && committeeChoice === "dd-margins",
  );

  const completedSteps = [s1Done, s2Done, s3Done, s4Done] as const;
  const isSummaryStep = step === 4;
  const canNext =
    step === 0 ? s1Done : step === 1 ? s2Done : step === 2 ? s3Done : step === 3 ? s4Done : false;

  const visualMultiple = isSummaryStep ? exitMultiple : step === 3 && s4Done ? 6.5 : 8.0;
  const visualSweep = isSummaryStep ? cashSweepPct : 40;
  const visualUnlocked = s2Done || s3Done || s4Done || isSummaryStep;
  const livePlay = computeLboSensitivity(exitMultiple, cashSweepPct);

  const summaryText = [
    "Simulador Private Equity (Paper LBO): Iberia Envases Industriales S.L. (datos ficticios)",
    "- Entrada: EV 160 M€ (8,0x), Deuda 80 M€ (4,0x), Equity 80 M€",
    "- Caso base Año 5 (8,0x, 40 % cash sweep): Cash sweep 52 M€, Deuda final 28 M€, Equity salida 212 M€",
    "- Retorno base: MOIC 2,65x, TIR 21,5 % (Waterfall: +80 M€ EBITDA, +52 M€ desapalancamiento, 0 M€ múltiplo)",
    "- Downside (6,5x): Equity salida 167 M€, MOIC 2,09x, TIR 15,9 %",
    `- Sensibilidad actual (${formatSpanishNumber(exitMultiple, 1)}x, ${formatSpanishNumber(cashSweepPct, 0)} % sweep): Equity ${formatSpanishNumber(livePlay.exitEquityM, 1)} M€, MOIC ${formatSpanishNumber(livePlay.moic, 2)}x, TIR ${formatSpanishNumber(livePlay.irrPct, 1)} %.`,
  ].join("\n");

  function handleReset() {
    setStep(0);
    setEntryEv("");
    setEntryDebt("");
    setEntryEquity("");
    setS1Checked(false);
    setSweepInput("");
    setExitDebtInput("");
    setExitEquityInput("");
    setS2Checked(false);
    setMoicInput("");
    setIrrInput("");
    setGrowthInput("");
    setDelevInput("");
    setMultInput("");
    setS3Checked(false);
    setDownEqInput("");
    setDownMoicInput("");
    setCommitteeChoice(null);
    setS4Checked(false);
    setExitMultiple(8.0);
    setCashSweepPct(40);
    setAnnouncement("Simulador LBO reiniciado.");
  }

  function submitStep1(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setS1Checked(true);
    const ok =
      gradeNumeric(entryEv, 160, 0.01).correct &&
      gradeNumeric(entryDebt, 80, 0.01).correct &&
      gradeNumeric(entryEquity, 80, 0.01).correct;
    setAnnouncement(
      ok
        ? "Paso 1 validado: EV 160, deuda 80 y equity 80 millones."
        : "Revisa el EV, la deuda inicial o el cheque de equity.",
    );
  }

  function submitStep2(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setS2Checked(true);
    const ok =
      gradeNumeric(sweepInput, 52, 0.01).correct &&
      gradeNumeric(exitDebtInput, 28, 0.01).correct &&
      gradeNumeric(exitEquityInput, 212, 0.01).correct;
    setAnnouncement(
      ok
        ? "Paso 2 validado: cash sweep 52, deuda residual 28 y equity de salida 212 millones."
        : "Comprueba el cash sweep acumulado, la deuda residual o el equity de salida.",
    );
  }

  function submitStep3(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setS3Checked(true);
    const ok =
      gradeNumeric(moicInput, 2.65, 0.02).correct &&
      gradeNumeric(irrInput, 21.5, 0.05).correct &&
      gradeNumeric(growthInput, 80, 0.01).correct &&
      gradeNumeric(delevInput, 52, 0.01).correct &&
      gradeNumeric(multInput, 0, 0.05).correct;
    setAnnouncement(
      ok
        ? "Paso 3 validado: MOIC 2,65x, TIR 21,5 % y cascada de retornos completa."
        : "Revisa el MOIC, la TIR aproximada o las tres palancas del waterfall.",
    );
  }

  function submitStep4(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    setS4Checked(true);
    const ok =
      gradeNumeric(downEqInput, 167, 0.01).correct &&
      gradeNumeric(downMoicInput, 2.09, 0.02).correct &&
      committeeChoice === "dd-margins";
    setAnnouncement(
      ok
        ? "Paso 4 validado: escenario downside resuelto."
        : "Revisa el equity a 6,5x, el MOIC o la recomendación de comité.",
    );
  }

  const draft = useMemo<CaseShellDraftConfig<LboDraftPayload>>(
    () => ({
      payload: {
        entryEv,
        entryDebt,
        entryEquity,
        s1Checked,
        sweepInput,
        exitDebtInput,
        exitEquityInput,
        s2Checked,
        moicInput,
        irrInput,
        growthInput,
        delevInput,
        multInput,
        s3Checked,
        downEqInput,
        downMoicInput,
        committeeChoice,
        s4Checked,
        exitMultiple,
        cashSweepPct,
      },
      hasProgress:
        step > 0 ||
        entryEv.trim().length > 0 ||
        entryDebt.trim().length > 0 ||
        entryEquity.trim().length > 0 ||
        s1Checked ||
        sweepInput.trim().length > 0 ||
        exitDebtInput.trim().length > 0 ||
        exitEquityInput.trim().length > 0 ||
        s2Checked ||
        moicInput.trim().length > 0 ||
        irrInput.trim().length > 0 ||
        growthInput.trim().length > 0 ||
        delevInput.trim().length > 0 ||
        multInput.trim().length > 0 ||
        s3Checked ||
        downEqInput.trim().length > 0 ||
        downMoicInput.trim().length > 0 ||
        committeeChoice !== null ||
        s4Checked ||
        exitMultiple !== 8.0 ||
        cashSweepPct !== 40,
      validatePayload: validateLboDraft,
      onRestore(restoredStep, p) {
        setStep(restoredStep);
        setEntryEv(p.entryEv);
        setEntryDebt(p.entryDebt);
        setEntryEquity(p.entryEquity);
        setS1Checked(p.s1Checked);
        setSweepInput(p.sweepInput);
        setExitDebtInput(p.exitDebtInput);
        setExitEquityInput(p.exitEquityInput);
        setS2Checked(p.s2Checked);
        setMoicInput(p.moicInput);
        setIrrInput(p.irrInput);
        setGrowthInput(p.growthInput);
        setDelevInput(p.delevInput);
        setMultInput(p.multInput);
        setS3Checked(p.s3Checked);
        setDownEqInput(p.downEqInput);
        setDownMoicInput(p.downMoicInput);
        setCommitteeChoice(p.committeeChoice);
        setS4Checked(p.s4Checked);
        setExitMultiple(p.exitMultiple);
        setCashSweepPct(p.cashSweepPct);
        setAnnouncement("Sesión recuperada.");
      },
    }),
    [
      step,
      entryEv,
      entryDebt,
      entryEquity,
      s1Checked,
      sweepInput,
      exitDebtInput,
      exitEquityInput,
      s2Checked,
      moicInput,
      irrInput,
      growthInput,
      delevInput,
      multInput,
      s3Checked,
      downEqInput,
      downMoicInput,
      committeeChoice,
      s4Checked,
      exitMultiple,
      cashSweepPct,
    ],
  );

  return (
    <InteractiveCaseShell
      industrySlug="private-equity"
      draft={draft}
      eyebrow="Simulador interactivo (datos ficticios para practicar)"
      title="Paper LBO en 4 pasos: Iberia Envases Industriales S.L."
      subtitle="Resuelve fuentes y usos, desapalancamiento, Returns Waterfall y downside a 6,5x. Al final desbloquearás la tabla interactiva de sensibilidad."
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
        <LboWaterfallSvg
          exitMultiple={visualMultiple}
          cashSweepPct={visualSweep}
          unlocked={visualUnlocked}
        />
      }
    >
      {step === 0 ? (
        <form className={sim.form} onSubmit={submitStep1} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 1: Fuentes y Usos a la entrada</h4>
            <p className={sim.stepPrompt}>
              Con EBITDA Año 0 de 20 M€, múltiplo de entrada 8,0x y deuda bancaria de 4,0x EBITDA,
              calcula la estructura inicial.
            </p>
          </div>

          <ul className={sim.facts} aria-label="Supuestos de entrada">
            <li className={sim.fact}>
              EBITDA Y0: <strong>20 M€</strong>
            </li>
            <li className={sim.fact}>
              Entry Multiple: <strong>8,0x</strong>
            </li>
            <li className={sim.fact}>
              Deuda senior: <strong>4,0x EBITDA</strong>
            </li>
          </ul>

          <div className={sim.fieldGrid}>
            <NumberField
              id={`${uid}-ev`}
              label="EV de entrada"
              unit="M€"
              placeholder="Ej. 160"
              grade={gEntryEv}
              value={entryEv}
              onChange={(value) => {
                setEntryEv(value);
                setS1Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-debt`}
              label="Deuda inicial"
              unit="M€"
              placeholder="Ej. 80"
              grade={gEntryDebt}
              value={entryDebt}
              onChange={(value) => {
                setEntryDebt(value);
                setS1Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-eq`}
              label="Cheque de Equity inicial"
              unit="M€"
              placeholder="Ej. 80"
              grade={gEntryEq}
              value={entryEquity}
              onChange={(value) => {
                setEntryEquity(value);
                setS1Checked(false);
              }}
            />
          </div>

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 1
          </button>

          {s1Checked ? (
            s1Done ? (
              <VerdictBanner tone="success" title="Paso 1 validado">
                EV de entrada 160 M€, financiado al 50 % con deuda senior (80 M€) y 50 % con equity
                del fondo (80 M€).
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa fuentes y usos">
                EV = 20 × 8,0x. Deuda = 20 × 4,0x. Equity inicial = EV − Deuda.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 1 ? (
        <form className={sim.form} onSubmit={submitStep2} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 2: Cash Sweep, deuda residual y Equity Año 5</h4>
            <p className={sim.stepPrompt}>
              El EBITDA suma 22 + 24 + 26 + 28 + 30 = 130 M€ en los 5 años, con un 40 % destinado a
              repagar deuda y salida a 8,0x sobre el EBITDA del Año 5 (30 M€).
            </p>
          </div>

          <div className={sim.fieldGrid}>
            <NumberField
              id={`${uid}-sweep`}
              label="Cash Sweep acumulado (5 años)"
              unit="M€"
              placeholder="Ej. 52"
              grade={gSweep}
              value={sweepInput}
              onChange={(value) => {
                setSweepInput(value);
                setS2Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-exdebt`}
              label="Deuda neta al final Año 5"
              unit="M€"
              placeholder="Ej. 28"
              grade={gExitDebt}
              value={exitDebtInput}
              onChange={(value) => {
                setExitDebtInput(value);
                setS2Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-exeq`}
              label="Equity de salida (a 8,0x)"
              unit="M€"
              placeholder="Ej. 212"
              grade={gExitEq}
              value={exitEquityInput}
              onChange={(value) => {
                setExitEquityInput(value);
                setS2Checked(false);
              }}
            />
          </div>

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 2
          </button>

          {s2Checked ? (
            s2Done ? (
              <VerdictBanner tone="success" title="Paso 2 validado: Waterfall activado">
                Cash sweep = 52 M€ (40 % de 130 M€), deuda residual = 28 M€, EV salida = 240 M€ y
                Equity de salida = 212 M€.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Comprueba las cifras del Año 5">
                Cash sweep = 130 × 0,40. Deuda final = 80 − Cash sweep. Equity salida = (30 × 8,0) −
                Deuda final.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 2 ? (
        <form className={sim.form} onSubmit={submitStep3} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 3: MOIC, TIR y Returns Waterfall</h4>
            <p className={sim.stepPrompt}>
              Con 80 M€ invertidos y 212 M€ recuperados en 5 años (+132 M€ de ganancia), calcula el
              MOIC, la TIR aproximada y el aporte de cada palanca.
            </p>
          </div>

          <div className={sim.fieldGrid}>
            <NumberField
              id={`${uid}-moic`}
              label="MOIC"
              unit="x"
              placeholder="Ej. 2,65"
              grade={gMoic}
              value={moicInput}
              onChange={(value) => {
                setMoicInput(value);
                setS3Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-irr`}
              label="TIR anualizada (aprox.)"
              unit="%"
              placeholder="Ej. 21,5"
              grade={gIrr}
              value={irrInput}
              onChange={(value) => {
                setIrrInput(value);
                setS3Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-growth`}
              label="Palanca: crecimiento EBITDA"
              unit="M€"
              placeholder="Ej. 80"
              grade={gGrowth}
              value={growthInput}
              onChange={(value) => {
                setGrowthInput(value);
                setS3Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-delev`}
              label="Palanca: desapalancamiento"
              unit="M€"
              placeholder="Ej. 52"
              grade={gDelev}
              value={delevInput}
              onChange={(value) => {
                setDelevInput(value);
                setS3Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-mult`}
              label="Palanca: expansión de múltiplo"
              unit="M€"
              placeholder="Ej. 0"
              grade={gMult}
              value={multInput}
              onChange={(value) => {
                setMultInput(value);
                setS3Checked(false);
              }}
            />
          </div>

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 3
          </button>

          {s3Checked ? (
            s3Done ? (
              <VerdictBanner tone="success" title="Paso 3 validado">
                MOIC 2,65x y TIR ~21,5 %. El 100 % de la ganancia (+132 M€) viene de crecimiento
                operativo (+80 M€) y repago de deuda (+52 M€), con 0 M€ de expansión de múltiplo.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa los retornos o la cascada">
                MOIC = 212 / 80 = 2,65x (entre 2,5x ≈ 20 % y 3,0x ≈ 25 % → ~21,5 %). Crecimiento =
                (30−20) × 8,0x; desapalancamiento = 80−28; múltiplo = 30 × (8,0−8,0).
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 3 ? (
        <form className={sim.form} onSubmit={submitStep4} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 4: Downside a 6,5x y criterio de comité</h4>
            <p className={sim.stepPrompt}>
              Si el múltiplo de salida cae 1,5 vueltas hasta 6,5x (manteniendo deuda final en 28 M€
              y EBITDA Año 5 en 30 M€), recalcula el retorno y elige la postura para el comité.
            </p>
          </div>

          <div className={sim.fieldGrid}>
            <NumberField
              id={`${uid}-downeq`}
              label="Equity de salida a 6,5x"
              unit="M€"
              placeholder="Ej. 167"
              grade={gDownEq}
              value={downEqInput}
              onChange={(value) => {
                setDownEqInput(value);
                setS4Checked(false);
              }}
            />

            <NumberField
              id={`${uid}-downmoic`}
              label="MOIC en escenario downside"
              unit="x"
              placeholder="Ej. 2,09"
              grade={gDownMoic}
              value={downMoicInput}
              onChange={(value) => {
                setDownMoicInput(value);
                setS4Checked(false);
              }}
            />
          </div>

          <RadioQuestion
            name={`${uid}-committee`}
            legend="¿Qué recomendación llevarías al comité de inversión?"
            choices={COMMITTEE_CHOICES}
            checked={s4Checked}
            value={committeeChoice}
            onChange={(id) => {
              setCommitteeChoice(id);
              setS4Checked(false);
            }}
          />

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 4
          </button>

          {s4Checked ? (
            s4Done ? (
              <VerdictBanner tone="success" title="Paso 4 validado">
                A 6,5x el EV cae 45 M€ (195 M€), dejando 167 M€ de Equity (2,09x, 15,9 % TIR). Pulsa
                «Ver resumen» para explorar el simulador completo de sensibilidad.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa el escenario downside">
                Nuevo EV = 30 × 6,5 = 195 M€; Equity = 195 − 28 = 167 M€; MOIC = 167 / 80 = 2,09x.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {isSummaryStep ? (
        <div className={sim.form}>
          <VerdictBanner
            tone={livePlay.moic >= 2 ? "success" : "info"}
            title={
              livePlay.moic >= 2
                ? "Por encima del umbral defensivo (≥ 2,0x)"
                : "Por debajo del umbral defensivo (< 2,0x)"
            }
          >
            Con salida a {formatSpanishNumber(exitMultiple, 1)}x y cash sweep del{" "}
            {formatSpanishNumber(cashSweepPct, 0)} %, el fondo obtiene{" "}
            <strong>{formatSpanishNumber(livePlay.moic, 2)}x MOIC</strong> y{" "}
            <strong>{formatSpanishNumber(livePlay.irrPct, 1)} % TIR</strong> (Equity salida{" "}
            {formatSpanishNumber(livePlay.exitEquityM, 1)} M€).
          </VerdictBanner>

          <div className={sim.playground}>
            <div className={sim.sliderGrid}>
              <div className={sim.sliderRow}>
                <div className={sim.sliderHead}>
                  <label htmlFor={`${uid}-exit-mult`} className={sim.label}>
                    Múltiplo de salida (6,0x – 10,0x)
                  </label>
                  <span className={sim.sliderVal}>{formatSpanishNumber(exitMultiple, 1)}x</span>
                </div>
                <input
                  id={`${uid}-exit-mult`}
                  className={sim.range}
                  type="range"
                  min={6.0}
                  max={10.0}
                  step={0.5}
                  value={exitMultiple}
                  onChange={(e) => setExitMultiple(Number(e.target.value))}
                />
              </div>

              <div className={sim.sliderRow}>
                <div className={sim.sliderHead}>
                  <label htmlFor={`${uid}-sweep-pct`} className={sim.label}>
                    Cash Sweep sobre EBITDA (25 % – 55 %)
                  </label>
                  <span className={sim.sliderVal}>{formatSpanishNumber(cashSweepPct, 0)} %</span>
                </div>
                <input
                  id={`${uid}-sweep-pct`}
                  className={sim.range}
                  type="range"
                  min={25}
                  max={55}
                  step={5}
                  value={cashSweepPct}
                  onChange={(e) => setCashSweepPct(Number(e.target.value))}
                />
              </div>
            </div>
            <p className={sim.stepPrompt}>
              Observa cómo cada +0,5x de múltiplo suma <strong>+15 M€</strong> al Equity final,
              mientras que subir el Cash Sweep en +5 pp añade <strong>+6,5 M€</strong> de
              desapalancamiento acumulado.
            </p>
          </div>
        </div>
      ) : null}
    </InteractiveCaseShell>
  );
}
