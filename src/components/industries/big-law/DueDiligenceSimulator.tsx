"use client";

import { useId, useState, type FormEvent } from "react";
import {
  InteractiveCaseShell,
  VerdictBanner,
  type SimulatorStepMeta,
} from "@/components/exercises/InteractiveCaseShell";
import styles from "./dd-simulator.module.css";

const STEPS: readonly SimulatorStepMeta[] = [
  { id: "coc", label: "Paso 1: Change of Control" },
  { id: "teams", label: "Paso 2: Laboral y Fiscal" },
  { id: "spa", label: "Paso 3: Garantías SPA" },
  { id: "memo", label: "Paso 4: Memo al socio" },
  { id: "resumen", label: "Resumen" },
];

const RISK_LEVEL_CHOICES = [
  {
    id: "critical",
    good: true,
    label:
      "Riesgo rojo (bloqueo de cierre): perder el 38 % de ingresos destruye la tesis de 12 M€.",
  },
  {
    id: "medium",
    good: false,
    label:
      "Riesgo medio: se puede firmar en 10 días y reclamar daños al vendedor si el cliente se va.",
  },
  {
    id: "low",
    good: false,
    label: "Riesgo bajo: los clientes rara vez ejercen cláusulas de cambio de control.",
  },
] as const;

const COC_MECHANISM_CHOICES = [
  {
    id: "cp-waiver",
    good: true,
    label:
      "Separar firma y cierre (signing/closing) e incluir el consentimiento escrito (waiver) del cliente como condición suspensiva.",
  },
  {
    id: "informal",
    good: false,
    label:
      "Aceptar firma y cierre simultáneo en 10 días con una llamada informal al cliente tras pagar.",
  },
  {
    id: "rep-only",
    good: false,
    label:
      "Añadir una manifestación general en el SPA dentro del cap del 10 % sin consultar al cliente.",
  },
] as const;

const TEAM_OPTIONS = [
  {
    id: "laboral",
    good: true,
    label: "Laboral",
    note: "Los 14 conductores en exclusiva con camiones rotulados y rutas fijadas apuntan a riesgo de falsos autónomos (cuotas SS, recargos y antigüedad).",
  },
  {
    id: "fiscal",
    good: true,
    label: "Fiscal",
    note: "El gasto de 320.000 € sin factura en un ejercicio no prescrito del IS expone a cuota, intereses y sanción tributaria.",
  },
  {
    id: "ip",
    good: false,
    label: "Propiedad Intelectual (patentes y software)",
    note: "No aparece ninguna contingencia de marcas, patentes o software en el data room.",
  },
  {
    id: "antitrust",
    good: false,
    label: "Competencia / Control de concentraciones UE",
    note: "Con un precio de 12 M€ y sin indicios de cuotas dominantes, la urgencia real del supuesto está en laboral y fiscal.",
  },
] as const;

const SPA_INDEMNITY_CHOICES = [
  {
    id: "specific-outside-cap",
    good: true,
    label:
      "Indemnidades específicas (specific indemnities) euro a euro, excluidas del cap del 10 % y de la exclusión por conocimiento previo.",
  },
  {
    id: "general-reps",
    good: false,
    label:
      "Incluirlo en las manifestaciones y garantías generales sujetas al cap del 10 % (1,2 M€) y a los umbrales de minimis.",
  },
] as const;

const SPA_SECURITY_CHOICES = [
  {
    id: "escrow",
    good: true,
    label:
      "Respaldar las indemnidades con retención de precio o depósito en garantía (escrow) durante el plazo de prescripción, o ajuste directo de precio.",
  },
  {
    id: "unsecured",
    good: false,
    label: "Pactar el pago del 100 % al contado al vendedor sin garantías adicionales de cobro.",
  },
] as const;

const MEMO_ORDER_CHOICES = [
  {
    id: "dealbreaker-first",
    good: true,
    label:
      "1.º Bloqueo de cierre (waiver cliente 38 % como condición suspensiva) → 2.º Protección económica (indemnidades específicas + escrow fuera del cap) → 3.º Alerta financiera por coste recurrente si pasan a plantilla.",
  },
  {
    id: "price-only",
    good: false,
    label:
      "1.º Pedir un descuento genérico del 5 % → 2.º Firmar en 10 días para no molestar al vendedor → 3.º Revisar laboral tras el cierre.",
  },
  {
    id: "chronological",
    good: false,
    label:
      "Listar todos los hallazgos del data room por orden alfabético sin distinguir riesgos de bloqueo de cierre frente a contingencias cuantificables.",
  },
] as const;

type RiskStatus = "open" | "progress" | "mitigated";

function RiskHeatMatrix({
  cocStatus,
  laborStatus,
  taxStatus,
}: {
  cocStatus: RiskStatus;
  laborStatus: RiskStatus;
  taxStatus: RiskStatus;
}) {
  const statusLabel = (s: RiskStatus, mitigatedText: string, progressText: string) =>
    s === "mitigated" ? mitigatedText : s === "progress" ? progressText : "Sin mitigar";

  const nodeClass = (s: RiskStatus) =>
    s === "mitigated"
      ? styles.nodeMitigated
      : s === "progress"
        ? styles.nodeProgress
        : styles.nodeOpen;

  return (
    <div className={styles.visualWrap}>
      <div className={styles.visualHead}>
        <h4 className={styles.visualTitle}>Matriz de riesgos: Norte Frío Logística (12 M€)</h4>
        <p className={styles.visualMeta}>Se actualiza conforme cierras cada protección en el SPA</p>
      </div>

      <div className={styles.matrixLayout}>
        <svg
          className={styles.svg}
          viewBox="0 0 280 210"
          role="img"
          aria-label={`Matriz de riesgos de due diligence: R1 Change of Control (${statusLabel(cocStatus, "protegido con condición suspensiva", "en análisis")}), R2 14 falsos autónomos (${statusLabel(laborStatus, "cubierto con indemnidad y escrow", "escalado a Laboral")}), R3 gasto fiscal 320.000 euros (${statusLabel(taxStatus, "cubierto con indemnidad y escrow", "escalado a Fiscal")}).`}
        >
          {/* 3x3 heat grid */}
          <rect x="44" y="14" width="72" height="52" className={styles.cellMid} />
          <rect x="116" y="14" width="72" height="52" className={styles.cellHigh} />
          <rect x="188" y="14" width="72" height="52" className={styles.cellHigh} />

          <rect x="44" y="66" width="72" height="52" className={styles.cellLow} />
          <rect x="116" y="66" width="72" height="52" className={styles.cellMid} />
          <rect x="188" y="66" width="72" height="52" className={styles.cellHigh} />

          <rect x="44" y="118" width="72" height="52" className={styles.cellLow} />
          <rect x="116" y="118" width="72" height="52" className={styles.cellLow} />
          <rect x="188" y="118" width="72" height="52" className={styles.cellMid} />

          {/* Axis labels */}
          <text x="152" y="192" textAnchor="middle" className={styles.axisLabel}>
            Probabilidad / urgencia →
          </text>
          <text
            x="16"
            y="92"
            textAnchor="middle"
            transform="rotate(-90 16 92)"
            className={styles.axisLabel}
          >
            Impacto negocio →
          </text>

          {/* R1: Change of Control 38% (top right: critical impact + immediate trigger) */}
          <circle cx="228" cy="36" r="15" className={nodeClass(cocStatus)} />
          <text x="228" y="40" textAnchor="middle" className={styles.nodeText}>
            R1
          </text>

          {/* R2: 14 falsos autónomos (high impact + high probability) */}
          <circle cx="158" cy="48" r="15" className={nodeClass(laborStatus)} />
          <text x="158" y="52" textAnchor="middle" className={styles.nodeText}>
            R2
          </text>

          {/* R3: Gasto fiscal 320k (medium-high impact + medium-high probability) */}
          <circle cx="192" cy="96" r="15" className={nodeClass(taxStatus)} />
          <text x="192" y="100" textAnchor="middle" className={styles.nodeText}>
            R3
          </text>
        </svg>

        <ul className={styles.riskList}>
          <li className={styles.riskItem} data-status={cocStatus}>
            <div className={styles.riskHead}>
              <span className={styles.riskName}>R1: Change of Control (38 %)</span>
              <span className={styles.riskBadge}>
                {statusLabel(cocStatus, "Condición suspensiva", "En revisión")}
              </span>
            </div>
            <p className={styles.riskDetail}>
              Resolución inmediata del cliente principal sin waiver previo.
            </p>
          </li>

          <li className={styles.riskItem} data-status={laborStatus}>
            <div className={styles.riskHead}>
              <span className={styles.riskName}>R2: 14 conductores autónomos</span>
              <span className={styles.riskBadge}>
                {statusLabel(laborStatus, "Indemnidad + Escrow", "Escalado Laboral")}
              </span>
            </div>
            <p className={styles.riskDetail}>
              Riesgo de recalificación laboral, Seguridad Social y margen futuro.
            </p>
          </li>

          <li className={styles.riskItem} data-status={taxStatus}>
            <div className={styles.riskHead}>
              <span className={styles.riskName}>R3: Gasto fiscal 320.000 €</span>
              <span className={styles.riskBadge}>
                {statusLabel(taxStatus, "Indemnidad + Escrow", "Escalado Fiscal")}
              </span>
            </div>
            <p className={styles.riskDetail}>
              Deducción sin factura en ejercicio no prescrito del Impuesto sobre Sociedades.
            </p>
          </li>
        </ul>
      </div>
    </div>
  );
}

/** 4-step interactive M&A Due Diligence simulator for Norte Frío Logística, S.L. */
export function DueDiligenceSimulator() {
  const uid = useId();
  const [step, setStep] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  // Step 1
  const [riskLevel, setRiskLevel] = useState<string | null>(null);
  const [cocMech, setCocMech] = useState<string | null>(null);
  const [s1Checked, setS1Checked] = useState(false);

  // Step 2
  const [teams, setTeams] = useState<string[]>([]);
  const [s2Checked, setS2Checked] = useState(false);

  // Step 3
  const [spaIndemnity, setSpaIndemnity] = useState<string | null>(null);
  const [spaSecurity, setSpaSecurity] = useState<string | null>(null);
  const [s3Checked, setS3Checked] = useState(false);

  // Step 4
  const [memoOrder, setMemoOrder] = useState<string | null>(null);
  const [s4Checked, setS4Checked] = useState(false);

  const s1Done = Boolean(s1Checked && riskLevel === "critical" && cocMech === "cp-waiver");
  const s2Exact = teams.length === 2 && teams.includes("laboral") && teams.includes("fiscal");
  const s2Done = Boolean(s2Checked && s2Exact);
  const s3Done = Boolean(
    s3Checked && spaIndemnity === "specific-outside-cap" && spaSecurity === "escrow",
  );
  const s4Done = Boolean(s4Checked && memoOrder === "dealbreaker-first");

  const completedSteps = [s1Done, s2Done, s3Done, s4Done] as const;
  const isSummaryStep = step === 4;
  const canNext =
    step === 0 ? s1Done : step === 1 ? s2Done : step === 2 ? s3Done : step === 3 ? s4Done : false;

  const cocStatus: RiskStatus = s1Done || isSummaryStep ? "mitigated" : "open";
  const laborStatus: RiskStatus =
    s3Done || isSummaryStep ? "mitigated" : s2Done ? "progress" : "open";
  const taxStatus: RiskStatus =
    s3Done || isSummaryStep ? "mitigated" : s2Done ? "progress" : "open";

  const summaryText = [
    "Simulador Big Law (M&A Due Diligence): Norte Frío Logística, S.L. (datos ficticios)",
    "1. Bloqueo de cierre (R1): separar signing y closing con waiver escrito del cliente principal (38 % ingresos) como condición suspensiva.",
    "2. Escalado especializado (R2 y R3): activar equipos de Laboral (14 falsos autónomos) y Fiscal (gasto 320.000 € sin soporte) para cuantificar exposición y costes futuros.",
    "3. Protección en el SPA: indemnidades específicas euro a euro fuera del cap del 10 % y sin exclusión por conocimiento previo, respaldadas por retención/escrow o ajuste de precio.",
    "4. Memo al socio: lista cerrada de tres condiciones al vendedor antes de avanzar en el borrador del SPA.",
  ].join("\n");

  function handleReset() {
    setStep(0);
    setRiskLevel(null);
    setCocMech(null);
    setS1Checked(false);
    setTeams([]);
    setS2Checked(false);
    setSpaIndemnity(null);
    setSpaSecurity(null);
    setS3Checked(false);
    setMemoOrder(null);
    setS4Checked(false);
    setAnnouncement("Simulador de due diligence reiniciado.");
  }

  function toggleTeam(id: string) {
    setTeams((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    setS2Checked(false);
  }

  function submitStep1(e: FormEvent) {
    e.preventDefault();
    setS1Checked(true);
    const ok = riskLevel === "critical" && cocMech === "cp-waiver";
    setAnnouncement(
      ok
        ? "Paso 1 validado: riesgo Change of Control mitigado con condición suspensiva."
        : "Revisa la clasificación del riesgo o el mecanismo contractual.",
    );
  }

  function submitStep2(e: FormEvent) {
    e.preventDefault();
    setS2Checked(true);
    setAnnouncement(
      s2Exact
        ? "Paso 2 validado: hallazgos escalados a Laboral y Fiscal."
        : "Selecciona exactamente los dos equipos afectados por el data room.",
    );
  }

  function submitStep3(e: FormEvent) {
    e.preventDefault();
    setS3Checked(true);
    const ok = spaIndemnity === "specific-outside-cap" && spaSecurity === "escrow";
    setAnnouncement(
      ok
        ? "Paso 3 validado: indemnidades específicas y garantía de cobro definidas."
        : "Revisa el tipo de garantía en el SPA o el mecanismo para asegurar el cobro.",
    );
  }

  function submitStep4(e: FormEvent) {
    e.preventDefault();
    setS4Checked(true);
    const ok = memoOrder === "dealbreaker-first";
    setAnnouncement(
      ok
        ? "Paso 4 validado: memo ejecutivo listo para el socio."
        : "Revisa la priorización ejecutiva para el socio.",
    );
  }

  return (
    <InteractiveCaseShell
      industrySlug="big-law"
      eyebrow="Simulador interactivo (datos ficticios para practicar)"
      title="Due Diligence M&A y estrategia de SPA: Norte Frío Logística, S.L."
      subtitle="Asesoras al comprador (Grupo Alcor Industrial, S.L., oferta 12 M€). Clasifica cada hallazgo del data room y blinda el contrato paso a paso."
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
        <RiskHeatMatrix cocStatus={cocStatus} laborStatus={laborStatus} taxStatus={taxStatus} />
      }
    >
      {step === 0 ? (
        <form className={styles.form} onSubmit={submitStep1} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>
              Paso 1: cláusula de cambio de control (38 % ingresos)
            </h4>
            <p className={styles.stepPrompt}>
              El cliente principal puede resolver el contrato sin penalización si cambia más del 50
              % del capital sin consentimiento previo, y el vendedor exige cerrar en 10 días.
            </p>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>1. ¿Cómo clasificas este hallazgo para el comprador?</legend>
            {RISK_LEVEL_CHOICES.map((c) => {
              const selected = riskLevel === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s1Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-risk`}
                    checked={selected}
                    onChange={() => {
                      setRiskLevel(c.id);
                      setS1Checked(false);
                    }}
                  />
                  <span>{c.label}</span>
                </label>
              );
            })}
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>2. ¿Qué solución contractual propones en el SPA?</legend>
            {COC_MECHANISM_CHOICES.map((c) => {
              const selected = cocMech === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s1Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-coc`}
                    checked={selected}
                    onChange={() => {
                      setCocMech(c.id);
                      setS1Checked(false);
                    }}
                  />
                  <span>{c.label}</span>
                </label>
              );
            })}
          </fieldset>

          <button type="submit" className={styles.checkBtn}>
            Comprobar paso 1
          </button>

          {s1Checked ? (
            s1Done ? (
              <VerdictBanner
                tone="success"
                title="Paso 1 validado: R1 bloqueado con condición suspensiva"
              >
                Separar firma y cierre con el waiver escrito como condición suspensiva evita pagar
                12 M€ por una empresa sin su principal contrato.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa la protección frente al cambio de control">
                Reclamar daños a posteriori no devuelve el 38 % de facturación: el comprador debe
                condicionar el cierre a obtener antes el consentimiento escrito.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 1 ? (
        <form className={styles.form} onSubmit={submitStep2} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 2: activar equipos especialistas</h4>
            <p className={styles.stepPrompt}>
              Detectas 14 conductores en exclusiva con camiones rotulados y rutas fijadas, más un
              gasto deducido de 320.000 € sin factura en el Impuesto sobre Sociedades. Marca qué
              equipos debes activar hoy mismo.
            </p>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>Selecciona exactamente los equipos especialistas que debes escalar:</legend>
            {TEAM_OPTIONS.map((opt) => {
              const checked = teams.includes(opt.id);
              const state = s2Checked
                ? checked
                  ? opt.good
                    ? "good"
                    : "bad"
                  : opt.good
                    ? "bad"
                    : undefined
                : undefined;
              return (
                <label key={opt.id} className={styles.option} data-state={state}>
                  <input type="checkbox" checked={checked} onChange={() => toggleTeam(opt.id)} />
                  <span>
                    <strong>{opt.label}</strong>
                    {s2Checked && (checked || opt.good) ? (
                      <em className={styles.inlineNote}>{opt.note}</em>
                    ) : null}
                  </span>
                </label>
              );
            })}
          </fieldset>

          <button type="submit" className={styles.checkBtn}>
            Comprobar paso 2
          </button>

          {s2Checked ? (
            s2Done ? (
              <VerdictBanner tone="success" title="Paso 2 validado: Laboral y Fiscal activados">
                Ambos equipos cuantificarán la horquilla máxima de exposición y el impacto
                recurrente en márgenes si los conductores pasan a plantilla.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Ajusta los equipos seleccionados">
                Marca solo los dos departamentos que corresponden a los 14 falsos autónomos y al
                gasto sin soporte de 320.000 €.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 2 ? (
        <form className={styles.form} onSubmit={submitStep3} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 3: estructura de garantías en el SPA</h4>
            <p className={styles.stepPrompt}>
              El vendedor propone limitar su responsabilidad total (cap) al 10 % del precio (1,2
              M€). Define cómo proteger económicamente al comprador ante riesgos ya conocidos.
            </p>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>
              1. ¿Qué cláusula cubre riesgos laborales y fiscales ya detectados en DD?
            </legend>
            {SPA_INDEMNITY_CHOICES.map((c) => {
              const selected = spaIndemnity === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s3Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-indemnity`}
                    checked={selected}
                    onChange={() => {
                      setSpaIndemnity(c.id);
                      setS3Checked(false);
                    }}
                  />
                  <span>{c.label}</span>
                </label>
              );
            })}
          </fieldset>

          <fieldset className={styles.fieldset}>
            <legend>
              2. ¿Cómo aseguras que el comprador podrá cobrar si se materializa el riesgo?
            </legend>
            {SPA_SECURITY_CHOICES.map((c) => {
              const selected = spaSecurity === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s3Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-security`}
                    checked={selected}
                    onChange={() => {
                      setSpaSecurity(c.id);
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
              <VerdictBanner tone="success" title="Paso 3 validado: R2 y R3 cubiertos en SPA">
                Indemnidades específicas euro a euro fuera del cap del 10 %, respaldadas con
                retención de precio o escrow durante el plazo de prescripción.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Refuerza la protección contractual">
                Los riesgos conocidos en due diligence suelen excluirse de las manifestaciones
                generales: requieren indemnidades específicas y garantía real de cobro.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 3 ? (
        <form className={styles.form} onSubmit={submitStep4} noValidate>
          <div className={styles.stepHead}>
            <h4 className={styles.stepTitle}>Paso 4: síntesis ejecutiva para el socio</h4>
            <p className={styles.stepPrompt}>
              El socio tiene cinco minutos antes de llamar al cliente. Elige la estructura de memo
              más útil para fijar la estrategia negociadora.
            </p>
          </div>

          <fieldset className={styles.fieldset}>
            <legend>¿Cómo ordenarías los tres puntos de tu correo ejecutivo?</legend>
            {MEMO_ORDER_CHOICES.map((c) => {
              const selected = memoOrder === c.id;
              return (
                <label
                  key={c.id}
                  className={styles.option}
                  data-state={s4Checked && selected ? (c.good ? "good" : "bad") : undefined}
                >
                  <input
                    type="radio"
                    name={`${uid}-memo`}
                    checked={selected}
                    onChange={() => {
                      setMemoOrder(c.id);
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
              <VerdictBanner tone="success" title="Paso 4 validado: Memo listo">
                Empezar por el bloqueo de cierre (waiver 38 %), seguir con la protección económica
                (indemnidades + escrow) y avisar del impacto en EBITDA futuro es la estructura que
                espera un socio de M&amp;A.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Prioriza por impacto en la operación">
                Un buen memo jurídico no enumera datos al azar: separa primero los bloqueos de
                cierre, luego las garantías económicas y finalmente el impacto en el negocio futuro.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {isSummaryStep ? (
        <div className={styles.form}>
          <VerdictBanner tone="success" title="Due diligence y estrategia de SPA completadas">
            Los tres hallazgos de Norte Frío Logística quedan clasificados y mitigados en el
            contrato de compraventa.
          </VerdictBanner>

          <div className={styles.memoCard}>
            <h4 className={styles.stepTitle}>Hoja de ruta negociadora (Grupo Alcor Industrial)</h4>
            <ol className={styles.memoList}>
              <li>
                <strong>Bloqueo de cierre (R1):</strong> rechazar firma y cierre en 10 días; exigir
                waiver escrito del cliente del 38 % como condición suspensiva.
              </li>
              <li>
                <strong>Cobertura económica (R2 y R3):</strong> escalar a Laboral y Fiscal, pactar
                indemnidades específicas euro a euro fuera del cap del 10 % y asegurar el cobro con
                retención de precio o escrow.
              </li>
              <li>
                <strong>Impacto recurrente:</strong> avisar al equipo financiero del comprador sobre
                el sobrecoste anual si los 14 conductores pasan a plantilla.
              </li>
            </ol>
          </div>
        </div>
      ) : null}
    </InteractiveCaseShell>
  );
}
