"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
import {
  InteractiveCaseShell,
  type CaseShellDraftConfig,
  type SimulatorStepMeta,
} from "@/components/exercises/InteractiveCaseShell";
import {
  isDraftRecord,
  readDraftBoolean,
  readDraftBooleanArray,
  readDraftNullableString,
  readDraftString,
  readDraftStringArray,
} from "@/lib/exercises/simulator-draft";
import { Callout } from "@/components/ui/Callout";
import {
  CHECKLIST,
  CLARIFYING,
  EXPECTED_COFFEES,
  PASSENGERS_PER_DAY,
  PROMPT,
  SHARE_BUY_DRINK,
  SHARE_CAPTURE,
  SHARE_COFFEE,
  STRUCTURES,
  SYNTHESES,
} from "./case-data";
import { checkAnswer, checklistScore, choiceScore, type Choice } from "./case-logic";
import styles from "./case.module.css";

const STEPS: readonly SimulatorStepMeta[] = [
  { id: "enunciado", label: "Enunciado" },
  { id: "preguntas", label: "Preguntas" },
  { id: "estructura", label: "Estructura" },
  { id: "datos", label: "Datos" },
  { id: "calculo", label: "Cálculo" },
  { id: "sintesis", label: "Síntesis" },
  { id: "resultado", label: "Resultado" },
];

const DRINK_BUYERS = Math.round(PASSENGERS_PER_DAY * SHARE_BUY_DRINK);
const COFFEE_BUYERS = Math.round(PASSENGERS_PER_DAY * SHARE_BUY_DRINK * SHARE_COFFEE);

/** es-ES locale skips the dot for 4-digit numbers; always group so it matches the copy. */
const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
const pct = (n: number) => `${Math.round(n * 100)} %`;

function SingleChoice({
  name,
  legend,
  choices,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  choices: Choice[];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const picked = choices.find((c) => c.id === value);
  return (
    <fieldset className={styles.fieldset}>
      <legend>{legend}</legend>
      {choices.map((c) => (
        <label
          key={c.id}
          className={styles.option}
          data-verdict={value === c.id ? (c.good ? "good" : "bad") : undefined}
        >
          <input
            type="radio"
            name={name}
            checked={value === c.id}
            onChange={() => onChange(c.id)}
          />
          <span>{c.label}</span>
        </label>
      ))}
      <p
        role="status"
        className={styles.feedback}
        data-verdict={picked ? (picked.good ? "good" : "bad") : undefined}
      >
        {picked ? picked.feedback : ""}
      </p>
    </fieldset>
  );
}

/** Persistent side-by-side Exhibit 1 table and progressive demand funnel visual. */
function DemandFunnelVisual({
  exhibitUnlocked,
  finalUnlocked,
}: {
  exhibitUnlocked: boolean;
  finalUnlocked: boolean;
}) {
  const exhibitRows = [
    { label: "Viajeros por día laborable", value: fmt(PASSENGERS_PER_DAY) },
    { label: "Compran bebida", value: pct(SHARE_BUY_DRINK) },
    { label: "Es café", value: pct(SHARE_COFFEE) },
    { label: "Cuota del local", value: pct(SHARE_CAPTURE) },
  ];

  const funnelStages = [
    {
      label: "Viajeros totales",
      value: fmt(PASSENGERS_PER_DAY),
      unlocked: exhibitUnlocked,
      widthPct: 100,
      tone: "step1" as const,
    },
    {
      label: exhibitUnlocked ? `Compran bebida (${pct(SHARE_BUY_DRINK)})` : "Compran bebida",
      value: fmt(DRINK_BUYERS),
      unlocked: exhibitUnlocked,
      widthPct: 42,
      tone: "step2" as const,
    },
    {
      label: exhibitUnlocked ? `Eligen café (${pct(SHARE_COFFEE)})` : "Eligen café",
      value: fmt(COFFEE_BUYERS),
      unlocked: exhibitUnlocked,
      widthPct: 26,
      tone: "step3" as const,
    },
    {
      label: exhibitUnlocked ? `Cafés del local (${pct(SHARE_CAPTURE)})` : "Cafés del local",
      value: fmt(EXPECTED_COFFEES),
      unlocked: finalUnlocked,
      widthPct: 14,
      tone: "final" as const,
    },
  ];

  return (
    <div className={styles.visualGrid}>
      <div className={styles.visualCol}>
        <h4 className={styles.visualHeading}>Exhibit 1: Datos de la estación (ficticios)</h4>
        <dl className={styles.exhibitCard}>
          {exhibitRows.map((row) => (
            <div key={row.label} className={styles.exhibitRow}>
              <dt className={styles.exhibitKey}>{row.label}</dt>
              <dd className={styles.exhibitVal} data-pending={exhibitUnlocked ? undefined : "true"}>
                {exhibitUnlocked ? row.value : "Pendiente"}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className={styles.visualCol}>
        <h4 className={styles.visualHeading}>Embudo de demanda</h4>
        <ol className={styles.funnel}>
          {funnelStages.map((stage) => (
            <li key={stage.tone} className={styles.funnelItem}>
              <div className={styles.funnelHead}>
                <span className={styles.funnelLabel}>{stage.label}</span>
                <span
                  className={styles.funnelValue}
                  data-final={stage.tone === "final" && stage.unlocked ? "true" : undefined}
                  data-pending={stage.unlocked ? undefined : "true"}
                >
                  {stage.unlocked ? stage.value : "?"}
                </span>
              </div>
              <span
                className={styles.funnelTrack}
                data-pending={stage.unlocked ? undefined : "true"}
                aria-hidden="true"
              >
                <span
                  className={styles.funnelBar}
                  data-tone={stage.tone}
                  style={{ inlineSize: stage.unlocked ? `${stage.widthPct}%` : "0%" }}
                />
              </span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

type CaseDraftPayload = {
  enunciadoDone: boolean;
  datosDone: boolean;
  questions: string[];
  structure: string | null;
  answer: string;
  checked: boolean;
  synthesis: string | null;
  ticks: boolean[];
};

function validateCaseDraft(raw: unknown): CaseDraftPayload | null {
  if (!isDraftRecord(raw)) return null;
  return {
    enunciadoDone: readDraftBoolean(raw.enunciadoDone),
    datosDone: readDraftBoolean(raw.datosDone),
    questions: readDraftStringArray(raw.questions, CLARIFYING.length),
    structure: readDraftNullableString(raw.structure),
    answer: readDraftString(raw.answer),
    checked: readDraftBoolean(raw.checked),
    synthesis: readDraftNullableString(raw.synthesis),
    ticks: readDraftBooleanArray(raw.ticks, CHECKLIST.length),
  };
}

/** Step-by-step market-sizing case. Plain React state, no server, no AI. */
export function CaseSimulator({ initialStep = 0 }: { initialStep?: number } = {}) {
  const uid = useId();
  const [step, setStep] = useState(initialStep);
  const [enunciadoDone, setEnunciadoDone] = useState(initialStep > 0);
  const [datosDone, setDatosDone] = useState(initialStep > 3);
  const [questions, setQuestions] = useState<string[]>([]);
  const [structure, setStructure] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [checked, setChecked] = useState(false);
  const [synthesis, setSynthesis] = useState<string | null>(null);
  const [ticks, setTicks] = useState<boolean[]>(CHECKLIST.map(() => false));
  const [announcement, setAnnouncement] = useState("");

  const result = checked ? checkAnswer(answer, EXPECTED_COFFEES) : null;
  const answerFeedbackId = `${uid}-answer-feedback`;
  const answerInvalid = result?.status === "invalid" || result?.status === "wrong";
  const passed = result?.status === "correct" || result?.status === "close";

  const isSummaryStep = step === 6;
  const exhibitUnlocked = step >= 3;
  const finalUnlocked = passed || isSummaryStep;

  const completedSteps = [
    enunciadoDone,
    questions.length > 0,
    structure !== null,
    datosDone,
    passed,
    synthesis !== null,
  ] as const;

  const canNext =
    step === 1
      ? questions.length > 0
      : step === 2
        ? structure !== null
        : step === 4
          ? passed
          : step === 5
            ? synthesis !== null
            : step < STEPS.length - 1;

  function handleStepChange(nextStep: number) {
    if (nextStep !== 0) {
      setEnunciadoDone(true);
    }
    if ((step === 3 && nextStep !== 3) || nextStep > 3) {
      setDatosDone(true);
    }
    setAnnouncement("");
    setStep(nextStep);
  }

  function handleReset() {
    setStep(0);
    setEnunciadoDone(false);
    setDatosDone(false);
    setQuestions([]);
    setStructure(null);
    setAnswer("");
    setChecked(false);
    setSynthesis(null);
    setTicks(CHECKLIST.map(() => false));
    setAnnouncement("Simulador reiniciado.");
  }

  function handleCheckSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setChecked(true);
    const nextResult = checkAnswer(answer, EXPECTED_COFFEES);
    if (nextResult.status === "invalid") {
      setAnnouncement("Escribe solo un número, por ejemplo 1080.");
    } else if (nextResult.status === "correct") {
      setAnnouncement("Correcto: 1.080 cafés al día.");
    } else if (nextResult.status === "close") {
      setAnnouncement("Muy cerca: se acepta, pero revisa el redondeo en cada paso.");
    } else {
      setAnnouncement("No coincide. Pista: multiplica los cuatro datos del exhibit, en orden.");
    }
  }

  const qScore = choiceScore(questions, CLARIFYING);
  const goodTotal = CLARIFYING.filter((c) => c.good).length;
  const selfScore = checklistScore(ticks.filter(Boolean).length, CHECKLIST.length);

  const formulaLine = `${fmt(PASSENGERS_PER_DAY)} × ${pct(SHARE_BUY_DRINK)} × ${pct(SHARE_COFFEE)} × ${pct(SHARE_CAPTURE)} = ${fmt(EXPECTED_COFFEES)} cafés al día`;

  const summaryText = [
    "Simulador Consultoría: Estimación de mercado, cafetería en estación de tren (datos ficticios)",
    `- Embudo de demanda: ${formulaLine}`,
    `- Preguntas aclaratorias útiles: ${qScore} de ${goodTotal}`,
    `- Autoevaluación: ${pct(selfScore)}`,
  ].join("\n");

  const draft = useMemo<CaseShellDraftConfig<CaseDraftPayload>>(
    () => ({
      payload: {
        enunciadoDone,
        datosDone,
        questions,
        structure,
        answer,
        checked,
        synthesis,
        ticks,
      },
      hasProgress:
        step > 0 ||
        enunciadoDone ||
        datosDone ||
        questions.length > 0 ||
        structure !== null ||
        answer.trim().length > 0 ||
        checked ||
        synthesis !== null ||
        ticks.some(Boolean),
      validatePayload: validateCaseDraft,
      onRestore(restoredStep, p) {
        setStep(restoredStep);
        setEnunciadoDone(p.enunciadoDone);
        setDatosDone(p.datosDone);
        setQuestions(p.questions);
        setStructure(p.structure);
        setAnswer(p.answer);
        setChecked(p.checked);
        setSynthesis(p.synthesis);
        setTicks(p.ticks);
        setAnnouncement("Sesión recuperada.");
      },
    }),
    [step, enunciadoDone, datosDone, questions, structure, answer, checked, synthesis, ticks],
  );

  return (
    <InteractiveCaseShell
      industrySlug="consultoria"
      eyebrow="Simulador interactivo (datos ficticios para practicar)"
      title="Estimación de mercado: cafetería en estación de tren"
      subtitle="Exhibit 1 y el embudo de demanda permanecen visibles mientras calculas."
      draft={draft}
      steps={STEPS}
      currentStep={step}
      completedSteps={completedSteps}
      onStepChange={handleStepChange}
      canNext={canNext}
      isSummaryStep={isSummaryStep}
      summaryText={summaryText}
      onReset={handleReset}
      statusAnnouncement={announcement}
      visual={
        <DemandFunnelVisual exhibitUnlocked={exhibitUnlocked} finalUnlocked={finalUnlocked} />
      }
    >
      {step === 0 && (
        <>
          <p className={styles.prompt}>{PROMPT}</p>
          <Callout tone="info" title="Cómo funciona">
            Sin IA, sin cuenta y sin enviar nada: todo ocurre en tu navegador. Cada paso te da
            pistas inmediatas.
          </Callout>
        </>
      )}

      {step === 1 && (
        <fieldset className={styles.fieldset}>
          <legend>Marca las preguntas que harías al entrevistador (algunas no sirven)</legend>
          {CLARIFYING.map((c) => (
            <label
              key={c.id}
              className={styles.option}
              data-verdict={questions.includes(c.id) ? (c.good ? "good" : "bad") : undefined}
            >
              <input
                type="checkbox"
                checked={questions.includes(c.id)}
                onChange={(e) =>
                  setQuestions((q) =>
                    e.target.checked ? [...q, c.id] : q.filter((x) => x !== c.id),
                  )
                }
              />
              <span>
                {c.label}
                {questions.includes(c.id) ? <em className={styles.inline}>{c.feedback}</em> : null}
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {step === 2 && (
        <SingleChoice
          name={`${uid}-structure`}
          legend="¿Cómo abordarías la estimación?"
          choices={STRUCTURES}
          value={structure}
          onChange={setStructure}
        />
      )}

      {step === 3 && (
        <table className={styles.table}>
          <caption>
            <span className={styles.exhibitN}>Exhibit 1</span> Datos de la estación (ficticios)
          </caption>
          <thead>
            <tr>
              <th scope="col">Dato</th>
              <th scope="col">Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">Viajeros por día laborable</th>
              <td>{fmt(PASSENGERS_PER_DAY)}</td>
            </tr>
            <tr>
              <th scope="row">Viajeros que compran alguna bebida en la estación</th>
              <td>{pct(SHARE_BUY_DRINK)}</td>
            </tr>
            <tr>
              <th scope="row">De esas bebidas, porcentaje que es café</th>
              <td>{pct(SHARE_COFFEE)}</td>
            </tr>
            <tr>
              <th scope="row">Cuota que captaría nuestro local frente a los demás</th>
              <td>{pct(SHARE_CAPTURE)}</td>
            </tr>
          </tbody>
        </table>
      )}

      {step === 4 && (
        <form className={styles.calcForm} onSubmit={handleCheckSubmit} noValidate>
          <label htmlFor={`${uid}-answer`} className={styles.label}>
            ¿Cuántos cafés al día vendería el local? Escribe el número.
          </label>
          <div className={styles.row}>
            <div
              className={styles.inputWrap}
              data-state={result ? (passed ? "good" : "bad") : undefined}
            >
              <input
                id={`${uid}-answer`}
                className={styles.input}
                inputMode="decimal"
                autoComplete="off"
                placeholder="Ej. 1080"
                value={answer}
                aria-invalid={answerInvalid ? true : undefined}
                aria-describedby={result ? answerFeedbackId : undefined}
                onChange={(e) => {
                  setAnswer(e.target.value);
                  setChecked(false);
                }}
              />
              <span className={styles.unit}>cafés/día</span>
            </div>
            <button type="submit" className={styles.btn}>
              Comprobar
            </button>
          </div>
          {result ? (
            <div
              id={answerFeedbackId}
              role="status"
              className={styles.verdict}
              data-tone={passed ? "success" : "danger"}
            >
              <p className={styles.verdictTitle}>
                {result.status === "correct" && "Correcto."}
                {result.status === "close" && "Muy cerca."}
                {result.status === "wrong" && "No coincide."}
                {result.status === "invalid" && "Formato no válido."}
              </p>
              <p className={styles.verdictBody}>
                {result.status === "invalid" && "Escribe solo un número, por ejemplo 1080."}
                {result.status === "correct" && `${formulaLine}.`}
                {result.status === "close" &&
                  "Muy cerca: se acepta, pero revisa el redondeo en cada paso."}
                {result.status === "wrong" &&
                  "No coincide. Pista: multiplica los cuatro datos del exhibit, en orden."}
              </p>
            </div>
          ) : null}
        </form>
      )}

      {step === 5 && (
        <SingleChoice
          name={`${uid}-synthesis`}
          legend="¿Cómo cierras la conversación con el cliente?"
          choices={SYNTHESES}
          value={synthesis}
          onChange={setSynthesis}
        />
      )}

      {step === 6 && (
        <>
          <h4 className={styles.h}>Respuesta modelo</h4>
          <p className={styles.paragraph}>
            {fmt(PASSENGERS_PER_DAY)} × {pct(SHARE_BUY_DRINK)} × {pct(SHARE_COFFEE)} ×{" "}
            {pct(SHARE_CAPTURE)} = <strong>{fmt(EXPECTED_COFFEES)} cafés al día</strong>.
            Comprobación de sensatez: repartidos en unas 16 horas abiertas son unos 68 cafés por
            hora, un ritmo plausible para un local pequeño.
          </p>
          <p className={styles.paragraph}>
            Preguntas útiles que marcaste: <strong>{qScore}</strong> de {goodTotal}.
          </p>
          <fieldset className={styles.fieldset}>
            <legend>Autoevaluación: marca lo que hiciste de verdad</legend>
            {CHECKLIST.map((item, i) => (
              <label key={item} className={styles.option}>
                <input
                  type="checkbox"
                  checked={ticks[i] ?? false}
                  onChange={(e) =>
                    setTicks((t) => t.map((v, j) => (j === i ? e.target.checked : v)))
                  }
                />
                <span>{item}</span>
              </label>
            ))}
          </fieldset>
          <p role="status" className={styles.feedback}>
            Autoevaluación: {pct(selfScore)}. Lo que no marcaste es lo que conviene practicar en voz
            alta.
          </p>
        </>
      )}
    </InteractiveCaseShell>
  );
}
