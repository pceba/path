"use client";

import { useId, useState, type FormEvent } from "react";
import {
  InteractiveCaseShell,
  VerdictBanner,
  type SimulatorStepMeta,
} from "@/components/exercises/InteractiveCaseShell";
import { gradeNumeric, type NumericGradeResult } from "@/lib/exercises/simulators";
import styles from "./ab-simulator.module.css";

const STEPS: readonly SimulatorStepMeta[] = [
  { id: "sql", label: "Paso 1: SQL 7d" },
  { id: "stats", label: "Paso 2: Lift y z" },
  { id: "guardrails", label: "Paso 3: Guardrails" },
  { id: "decision", label: "Paso 4: Decisión" },
  { id: "resumen", label: "Resumen" },
];

const SIG_CHOICES = [
  {
    id: "not-sig",
    good: true,
    label: "No es estadísticamente significativa al 5 % bilateral (|z| = 1,29 < 1,96; p ≈ 0,20).",
  },
  {
    id: "sig",
    good: false,
    label: "Sí es significativa: cualquier z superior a 1,0 confirma una mejora real.",
  },
] as const;

const GUARDRAIL_CHOICES = [
  {
    id: "refunds",
    good: true,
    label:
      "La tasa de reembolso se dispara del 4,0 % al 9,5 % (+5,5 pp): más del doble de devoluciones, síntoma de cobros accidentales o flujo confuso.",
  },
  {
    id: "latency",
    good: false,
    label:
      "La latencia de pantalla de pago pasa de 1,1 s a 1,2 s y bloquea por sí sola el lanzamiento.",
  },
  {
    id: "none",
    good: false,
    label: "Ninguna salvaguarda preocupa porque la conversión bruta de B es medio punto superior.",
  },
] as const;

const DECISION_CHOICES = [
  {
    id: "hold-iterate",
    good: true,
    label:
      "Mantener Control A (no lanzar B) e investigar los reembolsos de B por paso, dispositivo y soporte antes de diseñar una variante B2.",
  },
  {
    id: "ship-b",
    good: false,
    label: "Lanzar B al 100 % de usuarios para capturar el +0,50 pp cuanto antes.",
  },
  {
    id: "extend-as-is",
    good: false,
    label:
      "Prolongar el experimento dos semanas más sin tocar B para intentar alcanzar significación estadística.",
  },
] as const;

function GuardrailChartSvg({ highlightAlert }: { highlightAlert: boolean }) {
  const baseline = 148;
  const scalePct = 10.5; // 10% -> 105px

  const convAH = 8.0 * scalePct;
  const convBH = 8.5 * scalePct;
  const refAH = 4.0 * scalePct;
  const refBH = 9.5 * scalePct;

  return (
    <div className={styles.visualWrap}>
      <div className={styles.visualHead}>
        <h4 className={styles.visualTitle}>
          Experimento A/B BiciSur: Conversión 7d frente a Reembolsos (n = 10.000/rama)
        </h4>
        <p className={styles.visualMeta}>Latencia pago: Control A 1,1 s, Variante B 1,2 s</p>
      </div>

      <svg
        className={styles.svg}
        viewBox="0 0 560 184"
        role="img"
        aria-label="Comparativa Control A frente a Variante B en BiciSur: conversión a 7 días 8,0 % en A frente a 8,5 % en B (no significativo, z igual a 1,29); tasa de reembolso 4,0 % en A frente a 9,5 % en B (alerta crítica de más 5,5 puntos porcentuales)."
      >
        <line x1="20" y1={baseline} x2="540" y2={baseline} className={styles.svgAxis} />

        {/* Group 1: Conversion 7d */}
        <rect x="64" y="12" width="152" height="22" rx="11" className={styles.svgBadgeBg} />
        <text x="140" y="26" textAnchor="middle" className={styles.svgBadgeText}>
          +0,50 pp, z = 1,29 (no sig.)
        </text>

        <rect
          x="76"
          y={baseline - convAH}
          width="54"
          height={convAH}
          rx="5"
          className={styles.barControl}
        />
        <text x="103" y={baseline - convAH - 7} textAnchor="middle" className={styles.svgVal}>
          8,0 %
        </text>

        <rect
          x="146"
          y={baseline - convBH}
          width="54"
          height={convBH}
          rx="5"
          className={styles.barVariant}
        />
        <text x="173" y={baseline - convBH - 7} textAnchor="middle" className={styles.svgVal}>
          8,5 %
        </text>

        <text x="138" y="168" textAnchor="middle" className={styles.svgLabel}>
          Conversión neta 7 días
        </text>

        {/* Group 2: Refunds Guardrail */}
        <rect
          x="336"
          y="12"
          width="172"
          height="22"
          rx="11"
          className={highlightAlert ? styles.svgBadgeAlertBg : styles.svgBadgeBg}
        />
        <text
          x="422"
          y="26"
          textAnchor="middle"
          className={highlightAlert ? styles.svgBadgeAlertText : styles.svgBadgeText}
        >
          +5,5 pp (alerta guardrail)
        </text>

        <rect
          x="358"
          y={baseline - refAH}
          width="54"
          height={refAH}
          rx="5"
          className={styles.barControl}
        />
        <text x="385" y={baseline - refAH - 7} textAnchor="middle" className={styles.svgVal}>
          4,0 %
        </text>

        <rect
          x="428"
          y={baseline - refBH}
          width="54"
          height={refBH}
          rx="5"
          className={styles.barAlert}
        />
        <text x="455" y={baseline - refBH - 7} textAnchor="middle" className={styles.svgValAlert}>
          9,5 %
        </text>

        <text x="420" y="168" textAnchor="middle" className={styles.svgLabel}>
          Tasa de reembolso (guardrail)
        </text>
      </svg>

      <ul className={styles.legend}>
        <li className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchA}`} aria-hidden="true" />
          Control A (flujo actual)
        </li>
        <li className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchB}`} aria-hidden="true" />
          Variante B (conversión)
        </li>
        <li className={styles.legendItem}>
          <span className={`${styles.swatch} ${styles.swatchAlert}`} aria-hidden="true" />
          Variante B (reembolsos en alerta)
        </li>
      </ul>
    </div>
  );
}

/** 4-step interactive SQL + A/B Experimentation lab for BiciSur. */
export function AbTestSqlSimulator() {
  const uid = useId();
  const [step, setStep] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  // Step 1: SQL builder
  const [sqlJoin, setSqlJoin] = useState("");
  const [sqlAgg, setSqlAgg] = useState("");
  const [sqlMature, setSqlMature] = useState("");
  const [s1Checked, setS1Checked] = useState(false);

  // Step 2: Lift & z-score
  const [liftInput, setLiftInput] = useState("");
  const [zInput, setZInput] = useState("");
  const [sigChoice, setSigChoice] = useState<string | null>(null);
  const [s2Checked, setS2Checked] = useState(false);

  // Step 3: Guardrail
  const [guardrailChoice, setGuardrailChoice] = useState<string | null>(null);
  const [s3Checked, setS3Checked] = useState(false);

  // Step 4: Ship/Hold/Iterate
  const [decisionChoice, setDecisionChoice] = useState<string | null>(null);
  const [s4Checked, setS4Checked] = useState(false);

  const s1Done = Boolean(
    s1Checked && sqlJoin === "left-on" && sqlAgg === "distinct" && sqlMature === "mature-7d",
  );

  const gLift: NumericGradeResult | null = s2Checked ? gradeNumeric(liftInput, 6.25, 0.02) : null;
  const gZ: NumericGradeResult | null = s2Checked ? gradeNumeric(zInput, 1.29, 0.04) : null;
  const s2Done = Boolean(gLift?.correct && gZ?.correct && sigChoice === "not-sig");

  const s3Done = Boolean(s3Checked && guardrailChoice === "refunds");
  const s4Done = Boolean(s4Checked && decisionChoice === "hold-iterate");

  const completedSteps = [s1Done, s2Done, s3Done, s4Done] as const;
  const isSummaryStep = step === 4;
  const canNext =
    step === 0 ? s1Done : step === 1 ? s2Done : step === 2 ? s3Done : step === 3 ? s4Done : false;

  const previewSelect =
    sqlAgg === "distinct"
      ? `  COUNT(DISTINCT u.usuario_id) AS usuarios_asignados,\n  COUNT(DISTINCT p.usuario_id) AS convertidos_7d,\n  ROUND(COUNT(DISTINCT p.usuario_id)::numeric / COUNT(DISTINCT u.usuario_id), 4) AS conv_7d`
      : sqlAgg === "count-all"
        ? `  COUNT(*) AS filas_totales,\n  COUNT(p.pago_id) AS pagos_totales`
        : `  /* 1. Elige la agregación para evitar duplicados */`;

  const previewJoin =
    sqlJoin === "left-on"
      ? `LEFT JOIN pagos p\n  ON p.usuario_id = u.usuario_id\n  AND p.reembolsado = FALSE\n  AND p.fecha_pago >= u.fecha_alta\n  AND p.fecha_pago < u.fecha_alta + INTERVAL '7 days'`
      : sqlJoin === "left-where"
        ? `LEFT JOIN pagos p ON p.usuario_id = u.usuario_id\nWHERE p.reembolsado = FALSE -- ⚠ convierte el LEFT JOIN en INNER JOIN`
        : sqlJoin === "inner"
          ? `INNER JOIN pagos p ON p.usuario_id = u.usuario_id -- ⚠ elimina a los usuarios sin pago`
          : `/* 2. Elige el tipo de JOIN y dónde filtrar pagos */`;

  const previewWhere =
    sqlMature === "mature-7d"
      ? `WHERE u.fecha_alta < CURRENT_DATE - INTERVAL '7 days'`
      : sqlMature === "no-mature"
        ? `-- ⚠ sin filtro de maduración: sesgo de censura por la derecha`
        : `/* 3. Elige el filtro de maduración de ventana */`;

  const sqlSnippet = [
    "SELECT",
    "  u.variante,",
    previewSelect,
    "FROM usuarios u",
    previewJoin,
    previewWhere,
    "GROUP BY u.variante;",
  ].join("\n");

  const summaryText = [
    "Simulador Data Science (SQL + Test A/B): BiciSur (datos ficticios)",
    "• SQL conversión 7d: LEFT JOIN pagos con condiciones de reembolso y ventana dentro del ON + COUNT(DISTINCT) + filtro de maduración de 7 días.",
    "• Estadística: Control A 8,00 % vs Variante B 8,50 % → mejora absoluta +0,50 pp, relativa +6,25 %, z ≈ 1,29 (< 1,96, no significativo al 5 %).",
    "• Guardrail crítico: la tasa de reembolso sube de 4,0 % a 9,5 % (+5,5 pp).",
    "• Decisión: no lanzar B, mantener Control A e investigar los reembolsos por paso, dispositivo y soporte para iterar a B2.",
  ].join("\n");

  function handleReset() {
    setStep(0);
    setSqlJoin("");
    setSqlAgg("");
    setSqlMature("");
    setS1Checked(false);
    setLiftInput("");
    setZInput("");
    setSigChoice(null);
    setS2Checked(false);
    setGuardrailChoice(null);
    setS3Checked(false);
    setDecisionChoice(null);
    setS4Checked(false);
    setAnnouncement("Simulador de SQL y test A/B reiniciado.");
  }

  function submitStep1(e: FormEvent) {
    e.preventDefault();
    setS1Checked(true);
    const ok = sqlJoin === "left-on" && sqlAgg === "distinct" && sqlMature === "mature-7d";
    setAnnouncement(
      ok
        ? "Paso 1 validado: consulta SQL sin sesgos de join, duplicados ni censura."
        : "Revisa las cláusulas SQL marcadas en rojo.",
    );
  }

  function submitStep2(e: FormEvent) {
    e.preventDefault();
    setS2Checked(true);
    const ok =
      gradeNumeric(liftInput, 6.25, 0.02).correct &&
      gradeNumeric(zInput, 1.29, 0.04).correct &&
      sigChoice === "not-sig";
    setAnnouncement(
      ok
        ? "Paso 2 validado: mejora relativa +6,25 % y z igual a 1,29 (no significativo)."
        : "Revisa la mejora relativa, el estadístico z o su interpretación.",
    );
  }

  function submitStep3(e: FormEvent) {
    e.preventDefault();
    setS3Checked(true);
    setAnnouncement(
      guardrailChoice === "refunds"
        ? "Paso 3 validado: alerta crítica en la tasa de reembolsos."
        : "Fíjate en la barra roja del gráfico comparativo.",
    );
  }

  function submitStep4(e: FormEvent) {
    e.preventDefault();
    setS4Checked(true);
    setAnnouncement(
      decisionChoice === "hold-iterate"
        ? "Paso 4 validado: recomendación de mantener A e iterar B2."
        : "Revisa el equilibrio entre falta de significación y ruptura del guardrail.",
    );
  }

  return (
    <InteractiveCaseShell
      industrySlug="data-science"
      eyebrow="Simulador interactivo (datos ficticios para practicar)"
      title="Laboratorio SQL y evaluación de test A/B: BiciSur"
      subtitle="Construye la consulta sin sesgos, calcula el estadístico z, detecta el guardrail roto en el gráfico y formula tu recomendación al equipo de producto."
      steps={STEPS}
      currentStep={step}
      completedSteps={completedSteps}
      onStepChange={setStep}
      canNext={canNext}
      isSummaryStep={isSummaryStep}
      summaryText={summaryText}
      onReset={handleReset}
      statusAnnouncement={announcement}
      visual={<GuardrailChartSvg highlightAlert={step >= 2 || s3Done || isSummaryStep} />}
    >
      {step === 0 ? (
        <form className={styles.form} onSubmit={submitStep1} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>
              Paso 1: constructor de consulta SQL de conversión 7d
            </h4>
            <p className={styles.stepPrompt}>
              Elige las tres cláusulas clave para evitar los errores más frecuentes en entrevistas
              de Data Science (eliminar no pagadores, duplicar pagos y truncar la ventana de 7
              días).
            </p>
          </div>

          <div className={styles.selectGrid}>
            <div className={styles.selectField}>
              <label htmlFor={`${uid}-sql-join`} className={styles.label}>
                1. Unión entre usuarios y pagos (filtrando no reembolsados en 7 días)
              </label>
              <select
                id={`${uid}-sql-join`}
                className={styles.select}
                value={sqlJoin}
                data-state={s1Checked ? (sqlJoin === "left-on" ? "good" : "bad") : undefined}
                onChange={(e) => {
                  setSqlJoin(e.target.value);
                  setS1Checked(false);
                }}
              >
                <option value="">Selecciona la cláusula JOIN…</option>
                <option value="left-on">
                  LEFT JOIN pagos con p.reembolsado = FALSE y ventana 7d dentro del ON
                </option>
                <option value="left-where">
                  LEFT JOIN pagos y filtrar p.reembolsado = FALSE en el WHERE
                </option>
                <option value="inner">INNER JOIN pagos para unir solo a quienes pagaron</option>
              </select>
            </div>

            <div className={styles.selectField}>
              <label htmlFor={`${uid}-sql-agg`} className={styles.label}>
                2. Agregación de usuarios asignados y convertidos
              </label>
              <select
                id={`${uid}-sql-agg`}
                className={styles.select}
                value={sqlAgg}
                data-state={s1Checked ? (sqlAgg === "distinct" ? "good" : "bad") : undefined}
                onChange={(e) => {
                  setSqlAgg(e.target.value);
                  setS1Checked(false);
                }}
              >
                <option value="">Selecciona la agregación…</option>
                <option value="distinct">
                  COUNT(DISTINCT p.usuario_id) / COUNT(DISTINCT u.usuario_id)
                </option>
                <option value="count-all">COUNT(p.pago_id) / COUNT(*)</option>
              </select>
            </div>

            <div className={styles.selectField}>
              <label htmlFor={`${uid}-sql-mature`} className={styles.label}>
                3. Ventana de maduración de 7 días (evitar censura por la derecha)
              </label>
              <select
                id={`${uid}-sql-mature`}
                className={styles.select}
                value={sqlMature}
                data-state={s1Checked ? (sqlMature === "mature-7d" ? "good" : "bad") : undefined}
                onChange={(e) => {
                  setSqlMature(e.target.value);
                  setS1Checked(false);
                }}
              >
                <option value="">Selecciona el filtro temporal…</option>
                <option value="mature-7d">
                  WHERE u.fecha_alta &lt; CURRENT_DATE - INTERVAL &apos;7 days&apos;
                </option>
                <option value="no-mature">
                  Sin filtro de maduración: incluir usuarios dados de alta ayer
                </option>
              </select>
            </div>
          </div>

          <pre
            className={styles.sqlPreview}
            tabIndex={0}
            role="region"
            aria-label="Vista previa de la consulta SQL"
          >
            <code>{sqlSnippet}</code>
          </pre>

          <button type="submit" className={styles.checkBtn}>
            Comprobar paso 1
          </button>

          {s1Checked ? (
            s1Done ? (
              <VerdictBanner tone="success" title="Paso 1 validado: SQL limpio y sin sesgos">
                Filtrar pagos dentro del ON preserva a los usuarios que no pagaron, COUNT(DISTINCT)
                evita inflar la conversión por pagos repetidos y el filtro de 7 días garantiza
                cohortes maduras.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Tu consulta introduce un sesgo">
                Revisa que uses LEFT JOIN … ON (no WHERE sobre la tabla derecha), COUNT(DISTINCT) y
                exclusión de altas con menos de 7 días de antigüedad.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 1 ? (
        <form className={styles.form} onSubmit={submitStep2} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 2: mejora relativa y estadístico z</h4>
            <p className={styles.stepPrompt}>
              Control A convierte 8,00 % (800/10.000) y Variante B convierte 8,50 % (850/10.000).
              Calcula el lift relativo y el estadístico z (error estándar agrupado ≈ 0,00389).
            </p>
          </div>

          <div className={styles.fieldGrid}>
            <div className={styles.field}>
              <label htmlFor={`${uid}-lift`} className={styles.label}>
                Mejora relativa (lift)
              </label>
              <div
                className={styles.inputWrap}
                data-state={gLift ? (gLift.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-lift`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 6,25"
                  value={liftInput}
                  onChange={(e) => {
                    setLiftInput(e.target.value);
                    setS2Checked(false);
                  }}
                />
                <span className={styles.unit}>%</span>
              </div>
            </div>

            <div className={styles.field}>
              <label htmlFor={`${uid}-z`} className={styles.label}>
                Estadístico z
              </label>
              <div
                className={styles.inputWrap}
                data-state={gZ ? (gZ.correct ? "good" : "bad") : undefined}
              >
                <input
                  id={`${uid}-z`}
                  className={styles.input}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="Ej. 1,29"
                  value={zInput}
                  onChange={(e) => {
                    setZInput(e.target.value);
                    setS2Checked(false);
                  }}
                />
                <span className={styles.unit}>z</span>
              </div>
            </div>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>¿Es estadísticamente significativa la mejora al 5 % bilateral?</legend>
            {SIG_CHOICES.map((c) => {
              const selected = sigChoice === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s2Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-sig`}
                    checked={selected}
                    onChange={() => {
                      setSigChoice(c.id);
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
                Lift relativo = +0,50 / 8,00 = +6,25 %. Con z ≈ 1,29 (&lt; 1,96), el resultado no es
                estadísticamente significativo al 5 % y puede ser puro ruido muestral.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa el lift o el estadístico z">
                Mejora relativa = (8,50 − 8,00) / 8,00 = 6,25 %. Estadístico z = 0,0050 / 0,00389 ≈
                1,29 (&lt; 1,96).
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 2 ? (
        <form className={styles.form} onSubmit={submitStep3} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>
              Paso 3: lectura de métricas de salvaguarda (guardrails)
            </h4>
            <p className={styles.stepPrompt}>
              Observa el gráfico comparativo superior entre Control A y Variante B. ¿Qué señal de
              alarma aparece incluso antes de hablar de potencia estadística?
            </p>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>Identifica el fallo de salvaguarda:</legend>
            {GUARDRAIL_CHOICES.map((c) => {
              const selected = guardrailChoice === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s3Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-guard`}
                    checked={selected}
                    onChange={() => {
                      setGuardrailChoice(c.id);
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
              <VerdictBanner tone="success" title="Paso 3 validado: Guardrail roto detectado">
                Un salto de reembolsos del 4,0 % al 9,5 % (+5,5 pp) destruye margen (pasarela y
                soporte) y apunta a fricción engañosa o poca claridad en el resumen de precio.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa las métricas secundarias">
                La latencia apenas varía (+0,1 s), pero la tasa de reembolsos más que se duplica en
                la variante B.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 3 ? (
        <form className={styles.form} onSubmit={submitStep4} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 4: recomendación final al equipo de producto</h4>
            <p className={styles.stepPrompt}>
              Tienes que cerrar la reunión semanal con una decisión clara y el siguiente paso de
              investigación. ¿Qué recomiendas?
            </p>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>Elige la recomendación ejecutiva:</legend>
            {DECISION_CHOICES.map((c) => {
              const selected = decisionChoice === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s4Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-decision`}
                    checked={selected}
                    onChange={() => {
                      setDecisionChoice(c.id);
                      setS4Checked(false);
                    }}
                  />
                  <span>{c.label}</span>
                </label>
              );
            })}
          </fieldset>

          <button type="submit" className={styles.checkBtn}>
            Comprobar paso 4
          </button>

          {s4Checked ? (
            s4Done ? (
              <VerdictBanner tone="success" title="Paso 4 validado: Decisión de producto clara">
                Mantener Control A y desglosar los reembolsos de B por paso, dispositivo y motivo de
                soporte evita dañar a los usuarios mientras se prepara B2.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Reconsidera el riesgo del experimento">
                Ni lanzar B ni prolongar un flujo que duplica los reembolsos tiene sentido: hay que
                mantener Control A y diagnosticar la causa raíz antes de volver a testar.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {isSummaryStep ? (
        <div className={styles.form}>
          <VerdictBanner tone="success" title="Laboratorio SQL y A/B completado">
            Has validado la consulta SQL sin sesgos, el cálculo de lift (+6,25 %) y z (1,29), la
            alerta en reembolsos (9,5 %) y la recomendación de mantener Control A e iterar a B2.
          </VerdictBanner>

          <ul className={styles.summaryList}>
            <li>
              <strong>SQL:</strong> <code>LEFT JOIN ... ON</code> + <code>COUNT(DISTINCT)</code> +
              maduración de 7 días.
            </li>
            <li>
              <strong>Estadística:</strong> +0,50 pp (+6,25 % relativo), z ≈ 1,29 → no significativo
              al 5 % bilateral.
            </li>
            <li>
              <strong>Guardrail y decisión:</strong> reembolsos 4,0 % → 9,5 % (+5,5 pp) → no lanzar
              B; mantener Control A y diseñar B2 tras auditar la causa de las devoluciones.
            </li>
          </ul>
        </div>
      ) : null}
    </InteractiveCaseShell>
  );
}
