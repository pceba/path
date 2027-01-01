"use client";

import { useId, useMemo, useState, type FormEvent } from "react";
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
  readDraftString,
  readDraftStringArray,
} from "@/lib/exercises/simulator-draft";
import { RadioQuestion, SelectField } from "@/components/exercises/SimulatorFields";
import sim from "@/components/exercises/simulator.module.css";
import { Icon } from "@/components/icons";
import styles from "./rag-simulator.module.css";

const STEPS: readonly SimulatorStepMeta[] = [
  { id: "approach", label: "Paso 1: RAG vs FT" },
  { id: "retrieval", label: "Paso 2: Recuperación" },
  { id: "eval", label: "Paso 3: Evaluación" },
  { id: "guardrails", label: "Paso 4: Guardrails" },
  { id: "resumen", label: "Resumen" },
];

const APPROACH_CHOICES = [
  {
    id: "rag",
    good: true,
    label:
      "RAG como arquitectura principal: actualiza circulares semanales re-indexando en minutos, filtra por vigencia y entrega citas verificables.",
  },
  {
    id: "finetune",
    good: false,
    label:
      "Fine-tuning semanal de todo el modelo con los 4.500 documentos para que memorice comisiones y circulares.",
  },
  {
    id: "giant-prompt",
    good: false,
    label:
      "Pegar los 4.500 documentos completos en el prompt de cada consulta para evitar construir un índice.",
  },
] as const;

const RETRIEVAL_BLOCKS = [
  {
    id: "structural",
    good: true,
    label: "Troceado estructural respetando encabezados y tablas completas (sin partir filas)",
  },
  {
    id: "hybrid",
    good: true,
    label: "Búsqueda híbrida (BM25 léxico para códigos como «PYME-B» + embeddings densos)",
  },
  {
    id: "metadata",
    good: true,
    label: "Filtrado previo por metadatos de vigencia y versión activa",
  },
  {
    id: "reranker",
    good: true,
    label: "Re-ranker ligero sobre los 20 primeros candidatos para pasar top-4/5 al LLM",
  },
  {
    id: "fixed-window",
    good: false,
    label: "Ventanas fijas ciegas de 500 caracteres cortando tablas por la mitad",
  },
  {
    id: "dense-only",
    good: false,
    label: "Solo similitud vectorial densa sin índice léxico ni filtros",
  },
] as const;

const REQUIRED_RETRIEVAL = ["structural", "hybrid", "metadata", "reranker"] as const;

function StageBadge({
  x,
  width,
  done,
  active,
}: {
  x: number;
  width: number;
  done: boolean;
  active: boolean;
}) {
  const cx = x + width - 6;
  const cy = 18;

  if (done) {
    return (
      <g aria-hidden="true" data-stage-badge="done">
        <circle cx={cx} cy={cy} r={7} className={styles.stageDoneBadge} />
        <path
          d={`M${cx - 3.1} ${cy + 0.2} L${cx - 0.8} ${cy + 2.5} L${cx + 3.2} ${cy - 2.3}`}
          className={styles.stageDoneCheck}
        />
      </g>
    );
  }

  if (active) {
    return (
      <g aria-hidden="true" data-stage-badge="active">
        <circle cx={cx} cy={cy} r={5.5} className={styles.stageActiveRing} />
        <circle cx={cx} cy={cy} r={2.5} className={styles.stageActiveDot} />
      </g>
    );
  }

  return null;
}

function RagPipelineSvg({
  s1Done,
  s2Done,
  s3Done,
  s4Done,
}: {
  s1Done: boolean;
  s2Done: boolean;
  s3Done: boolean;
  s4Done: boolean;
}) {
  const stageClass = (done: boolean, active: boolean) =>
    done ? styles.stageDone : active ? styles.stageActive : styles.stagePending;

  return (
    <div className={sim.visualWrap}>
      <div className={sim.visualHead}>
        <h4 className={sim.visualTitle}>Pipeline RAG en vivo: Banca Iberia Digital</h4>
        <p className={sim.visualMeta}>
          {[s1Done, s2Done, s3Done, s4Done].filter(Boolean).length} / 4 etapas validadas
        </p>
      </div>

      <svg
        className={sim.svg}
        viewBox="0 0 600 94"
        role="img"
        aria-label={`Diagrama del pipeline RAG: 1 Filtro PII (${s4Done ? "validado" : "pendiente"}), 2 Ingesta estructural y metadatos (${s2Done ? "validado" : "pendiente"}), 3 Híbrido BM25 más embeddings y re-ranker (${s2Done ? "validado" : "pendiente"}), 4 LLM con citas y abstención (${s1Done && s4Done ? "validado" : s1Done ? "parcial" : "pendiente"}), 5 Evaluación Recall@5, Faithfulness y TTFT (${s3Done ? "validado" : "pendiente"}).`}
      >
        {/* Stage 1: PII Guardrail */}
        <rect x="6" y="12" width="104" height="70" rx="8" className={stageClass(s4Done, false)} />
        <StageBadge x={6} width={104} done={s4Done} active={false} />
        <text x="58" y="30" textAnchor="middle" className={styles.stageNum}>
          1. ENTRADA
        </text>
        <text x="58" y="48" textAnchor="middle" className={styles.stageTitle}>
          Filtro PII
        </text>
        <text x="58" y="64" textAnchor="middle" className={styles.stageSub}>
          DNI / IBAN
        </text>

        <path d="M110 47 L126 47" className={s4Done ? styles.arrowDone : styles.arrow} />

        {/* Stage 2: Structural Ingest */}
        <rect
          x="128"
          y="12"
          width="104"
          height="70"
          rx="8"
          className={stageClass(s2Done, s1Done)}
        />
        <StageBadge x={128} width={104} done={s2Done} active={s1Done} />
        <text x="180" y="30" textAnchor="middle" className={styles.stageNum}>
          2. ÍNDICE
        </text>
        <text x="180" y="48" textAnchor="middle" className={styles.stageTitle}>
          Chunks + Vigencia
        </text>
        <text x="180" y="64" textAnchor="middle" className={styles.stageSub}>
          Tablas completas
        </text>

        <path d="M232 47 L248 47" className={s2Done ? styles.arrowDone : styles.arrow} />

        {/* Stage 3: Hybrid + Reranker */}
        <rect
          x="250"
          y="12"
          width="104"
          height="70"
          rx="8"
          className={stageClass(s2Done, s1Done)}
        />
        <StageBadge x={250} width={104} done={s2Done} active={s1Done} />
        <text x="302" y="30" textAnchor="middle" className={styles.stageNum}>
          3. RETRIEVAL
        </text>
        <text x="302" y="48" textAnchor="middle" className={styles.stageTitle}>
          BM25 + Dense
        </text>
        <text x="302" y="64" textAnchor="middle" className={styles.stageSub}>
          Re-ranker top-5
        </text>

        <path d="M354 47 L370 47" className={s1Done ? styles.arrowDone : styles.arrow} />

        {/* Stage 4: Grounded LLM */}
        <rect
          x="372"
          y="12"
          width="104"
          height="70"
          rx="8"
          className={stageClass(s1Done && s4Done, s1Done)}
        />
        <StageBadge x={372} width={104} done={s1Done && s4Done} active={s1Done} />
        <text x="424" y="30" textAnchor="middle" className={styles.stageNum}>
          4. LLM RAG
        </text>
        <text x="424" y="48" textAnchor="middle" className={styles.stageTitle}>
          Citas + Umbral
        </text>
        <text x="424" y="64" textAnchor="middle" className={styles.stageSub}>
          Abstención segura
        </text>

        <path d="M476 47 L492 47" className={s3Done ? styles.arrowDone : styles.arrow} />

        {/* Stage 5: Eval Triad */}
        <rect x="494" y="12" width="100" height="70" rx="8" className={stageClass(s3Done, false)} />
        <StageBadge x={494} width={100} done={s3Done} active={false} />
        <text x="544" y="30" textAnchor="middle" className={styles.stageNum}>
          5. EVAL
        </text>
        <text x="544" y="48" textAnchor="middle" className={styles.stageTitle}>
          Tríada p95
        </text>
        <text x="544" y="64" textAnchor="middle" className={styles.stageSub}>
          Recall y fidelidad
        </text>
      </svg>

      <ul className={styles.constraints} aria-label="Restricciones del sistema">
        <li className={styles.constraint}>
          <strong>4.500</strong> docs (cambios semanales)
        </li>
        <li className={styles.constraint}>
          <strong>20.000</strong> consultas/día
        </li>
        <li className={styles.constraint}>
          TTFT p95 <strong>&lt; 1,5 s</strong>, total <strong>&lt; 5 s</strong>
        </li>
        <li className={styles.constraint}>
          <strong>0 PII</strong> a modelos externos
        </li>
      </ul>
    </div>
  );
}

type RagDraftPayload = {
  approach: string | null;
  s1Checked: boolean;
  blocks: string[];
  s2Checked: boolean;
  evalRetrieval: string;
  evalGen: string;
  evalOps: string;
  s3Checked: boolean;
  guardPii: string;
  guardStale: string;
  guardHallucination: string;
  s4Checked: boolean;
};

function validateRagDraft(raw: unknown): RagDraftPayload | null {
  if (!isDraftRecord(raw)) return null;
  return {
    approach: readDraftNullableString(raw.approach),
    s1Checked: readDraftBoolean(raw.s1Checked),
    blocks: readDraftStringArray(raw.blocks, 12),
    s2Checked: readDraftBoolean(raw.s2Checked),
    evalRetrieval: readDraftString(raw.evalRetrieval),
    evalGen: readDraftString(raw.evalGen),
    evalOps: readDraftString(raw.evalOps),
    s3Checked: readDraftBoolean(raw.s3Checked),
    guardPii: readDraftString(raw.guardPii),
    guardStale: readDraftString(raw.guardStale),
    guardHallucination: readDraftString(raw.guardHallucination),
    s4Checked: readDraftBoolean(raw.s4Checked),
  };
}

/** 4-step interactive RAG System Design simulator for Banca Iberia Digital. */
export function RagArchitectureSimulator() {
  const uid = useId();
  const [step, setStep] = useState(0);
  const [announcement, setAnnouncement] = useState("");

  // Step 1
  const [approach, setApproach] = useState<string | null>(null);
  const [s1Checked, setS1Checked] = useState(false);

  // Step 2
  const [blocks, setBlocks] = useState<string[]>([]);
  const [s2Checked, setS2Checked] = useState(false);

  // Step 3: Eval triad
  const [evalRetrieval, setEvalRetrieval] = useState("");
  const [evalGen, setEvalGen] = useState("");
  const [evalOps, setEvalOps] = useState("");
  const [s3Checked, setS3Checked] = useState(false);

  // Step 4: Guardrails
  const [guardPii, setGuardPii] = useState("");
  const [guardStale, setGuardStale] = useState("");
  const [guardHallucination, setGuardHallucination] = useState("");
  const [s4Checked, setS4Checked] = useState(false);

  const s1Done = Boolean(s1Checked && approach === "rag");
  const s2Exact =
    blocks.length === REQUIRED_RETRIEVAL.length &&
    REQUIRED_RETRIEVAL.every((id) => blocks.includes(id));
  const s2Done = Boolean(s2Checked && s2Exact);
  const s3Done = Boolean(
    s3Checked &&
    evalRetrieval === "recall-mrr" &&
    evalGen === "faithfulness-abstention" &&
    evalOps === "ttft-latency-cost",
  );
  const s4Done = Boolean(
    s4Checked &&
    guardPii === "pii-filter-vpc" &&
    guardStale === "metadata-deprecate" &&
    guardHallucination === "reranker-threshold",
  );

  const completedSteps = [s1Done, s2Done, s3Done, s4Done] as const;
  const isSummaryStep = step === 4;
  const canNext =
    step === 0 ? s1Done : step === 1 ? s2Done : step === 2 ? s3Done : step === 3 ? s4Done : false;

  const summaryText = [
    "Simulador Inteligencia Artificial (Diseño RAG): Banca Iberia Digital (datos ficticios)",
    "• Enfoque: RAG sobre índice versionado (actualización semanal barata + citas verificables + filtro de vigencia).",
    "• Recuperación: troceado estructural preservando tablas + búsqueda híbrida BM25/Dense + filtro de vigencia + re-ranker top-20→top-5.",
    "• Evaluación (golden set 150-300 preguntas): Recall@5 y MRR (recuperación), Faithfulness y abstención (generación), TTFT p95 < 1,5 s / total < 5 s y coste (operación).",
    "• Guardrails: filtro PII determinista + VPC europea/retención cero, baja automática de circulares caducadas y umbral de confianza con abstención.",
  ].join("\n");

  function handleReset() {
    setStep(0);
    setApproach(null);
    setS1Checked(false);
    setBlocks([]);
    setS2Checked(false);
    setEvalRetrieval("");
    setEvalGen("");
    setEvalOps("");
    setS3Checked(false);
    setGuardPii("");
    setGuardStale("");
    setGuardHallucination("");
    setS4Checked(false);
    setAnnouncement("Simulador de arquitectura RAG reiniciado.");
  }

  function toggleBlock(id: string) {
    setBlocks((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
    setS2Checked(false);
  }

  function submitStep1(e: FormEvent) {
    e.preventDefault();
    setS1Checked(true);
    setAnnouncement(
      approach === "rag"
        ? "Paso 1 validado: RAG seleccionado como arquitectura principal."
        : "Revisa por qué RAG encaja mejor con actualizaciones semanales y citas.",
    );
  }

  function submitStep2(e: FormEvent) {
    e.preventDefault();
    setS2Checked(true);
    setAnnouncement(
      s2Exact
        ? "Paso 2 validado: ingesta estructural, búsqueda híbrida, metadatos y re-ranker."
        : "Marca los 4 bloques esenciales y desmarca los antipatrones.",
    );
  }

  function submitStep3(e: FormEvent) {
    e.preventDefault();
    setS3Checked(true);
    const ok =
      evalRetrieval === "recall-mrr" &&
      evalGen === "faithfulness-abstention" &&
      evalOps === "ttft-latency-cost";
    setAnnouncement(
      ok
        ? "Paso 3 validado: tríada de evaluación configurada."
        : "Empareja cada pilar con su métrica correspondiente.",
    );
  }

  function submitStep4(e: FormEvent) {
    e.preventDefault();
    setS4Checked(true);
    const ok =
      guardPii === "pii-filter-vpc" &&
      guardStale === "metadata-deprecate" &&
      guardHallucination === "reranker-threshold";
    setAnnouncement(
      ok
        ? "Paso 4 validado: todos los guardrails de producción están activos."
        : "Asigna la mitigación técnica concreta a cada modo de fallo.",
    );
  }

  const draft = useMemo<CaseShellDraftConfig<RagDraftPayload>>(
    () => ({
      payload: {
        approach,
        s1Checked,
        blocks,
        s2Checked,
        evalRetrieval,
        evalGen,
        evalOps,
        s3Checked,
        guardPii,
        guardStale,
        guardHallucination,
        s4Checked,
      },
      hasProgress:
        step > 0 ||
        approach !== null ||
        s1Checked ||
        blocks.length > 0 ||
        s2Checked ||
        evalRetrieval !== "" ||
        evalGen !== "" ||
        evalOps !== "" ||
        s3Checked ||
        guardPii !== "" ||
        guardStale !== "" ||
        guardHallucination !== "" ||
        s4Checked,
      validatePayload: validateRagDraft,
      onRestore(restoredStep, p) {
        setStep(restoredStep);
        setApproach(p.approach);
        setS1Checked(p.s1Checked);
        setBlocks(p.blocks);
        setS2Checked(p.s2Checked);
        setEvalRetrieval(p.evalRetrieval);
        setEvalGen(p.evalGen);
        setEvalOps(p.evalOps);
        setS3Checked(p.s3Checked);
        setGuardPii(p.guardPii);
        setGuardStale(p.guardStale);
        setGuardHallucination(p.guardHallucination);
        setS4Checked(p.s4Checked);
        setAnnouncement("Sesión recuperada.");
      },
    }),
    [
      step,
      approach,
      s1Checked,
      blocks,
      s2Checked,
      evalRetrieval,
      evalGen,
      evalOps,
      s3Checked,
      guardPii,
      guardStale,
      guardHallucination,
      s4Checked,
    ],
  );

  return (
    <InteractiveCaseShell
      industrySlug="inteligencia-artificial"
      draft={draft}
      eyebrow="Simulador interactivo (datos ficticios para practicar)"
      title="Diseño de sistema RAG en producción: Banca Iberia Digital"
      subtitle="Valida cada etapa del diagrama para pasar de un requisito de negocio bancario a una arquitectura trazable, evaluada y segura."
      steps={STEPS}
      currentStep={step}
      completedSteps={completedSteps}
      onStepChange={setStep}
      canNext={canNext}
      isSummaryStep={isSummaryStep}
      summaryText={summaryText}
      onReset={handleReset}
      statusAnnouncement={announcement}
      visual={<RagPipelineSvg s1Done={s1Done} s2Done={s2Done} s3Done={s3Done} s4Done={s4Done} />}
    >
      {step === 0 ? (
        <form className={sim.form} onSubmit={submitStep1} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 1: elegir enfoque (RAG frente a fine-tuning)</h4>
            <p className={sim.stepPrompt}>
              Los 4.500 documentos cambian cada semana y cada respuesta exige citar norma y versión
              vigente. ¿Qué arquitectura eliges?
            </p>
          </div>

          <RadioQuestion
            name={`${uid}-approach`}
            legend="Selecciona la arquitectura principal:"
            choices={APPROACH_CHOICES}
            checked={s1Checked}
            value={approach}
            onChange={(id) => {
              setApproach(id);
              setS1Checked(false);
            }}
          />

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 1
          </button>

          {s1Checked ? (
            s1Done ? (
              <VerdictBanner tone="success" title="Paso 1 validado: Base RAG definida">
                RAG separa el conocimiento cambiante de los pesos del modelo: re-indexar una
                circular nueva tarda minutos y permite citar documento y versión.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa las restricciones del caso">
                El fine-tuning no sirve como base de datos viva con cambios semanales ni garantiza
                trazabilidad por fuente; meter 4.500 documentos en el prompt rompe latencia y coste.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 1 ? (
        <form className={sim.form} onSubmit={submitStep2} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 2: ingesta, troceado y recuperación</h4>
            <p className={sim.stepPrompt}>
              Hay tablas de comisiones y códigos exactos («Circular 2026-14», «Tarifa PYME-B»).
              Selecciona los 4 bloques correctos de tu pipeline de recuperación.
            </p>
          </div>

          <fieldset
            className={sim.fieldset}
            aria-invalid={s2Checked && !s2Done ? true : undefined}
            aria-describedby={s2Checked ? `${uid}-retrieval-status` : undefined}
          >
            <legend>Marca exactamente los 4 componentes que incluirías:</legend>
            {RETRIEVAL_BLOCKS.map((b) => {
              const checked = blocks.includes(b.id);
              const state = s2Checked
                ? checked
                  ? b.good
                    ? "good"
                    : "bad"
                  : b.good
                    ? "bad"
                    : undefined
                : undefined;
              return (
                <label key={b.id} className={sim.option} data-state={state}>
                  <input type="checkbox" checked={checked} onChange={() => toggleBlock(b.id)} />
                  <span className={sim.optionContent}>
                    <span>{b.label}</span>
                    {state ? (
                      <span className={sim.optionCue} data-state={state}>
                        <Icon
                          name={state === "good" ? "success" : "danger"}
                          size={14}
                          className={sim.fieldStatusIcon}
                        />
                        <span>
                          {state === "good" ? "Correcto" : checked ? "No incluir" : "Falta marcar"}
                        </span>
                      </span>
                    ) : null}
                  </span>
                </label>
              );
            })}
            {s2Checked ? (
              <p
                id={`${uid}-retrieval-status`}
                className={sim.fieldStatus}
                data-state={s2Done ? "good" : "bad"}
              >
                <Icon
                  name={s2Done ? "success" : "danger"}
                  size={14}
                  className={sim.fieldStatusIcon}
                />
                <span>
                  {s2Done
                    ? "Correcto: 4 bloques clave seleccionados"
                    : "Revisa los bloques marcados y los que faltan"}
                </span>
              </p>
            ) : null}
          </fieldset>

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 2
          </button>

          {s2Checked ? (
            s2Done ? (
              <VerdictBanner tone="success" title="Paso 2 validado: Etapas 2 y 3 activadas">
                Troceado estructural + híbrido BM25/Dense + filtro de vigencia + re-ranker cubre
                tanto códigos exactos como lenguaje natural sin romper tablas.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa los bloques de recuperación">
                Necesitas los 4 bloques (troceado estructural, búsqueda híbrida, metadatos de
                vigencia y re-ranker) y evitar ventanas ciegas o búsqueda solo densa.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 2 ? (
        <form className={sim.form} onSubmit={submitStep3} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 3: tríada de evaluación pre-lanzamiento</h4>
            <p className={sim.stepPrompt}>
              Sobre un conjunto dorado de 150–300 preguntas validadas, asigna la métrica correcta a
              cada capa del sistema.
            </p>
          </div>

          <div className={sim.selectGrid}>
            <SelectField
              id={`${uid}-eval-ret`}
              label="1. Capa de recuperación (¿encontró el fragmento correcto?)"
              answer="recall-mrr"
              checked={s3Checked}
              value={evalRetrieval}
              onChange={(value) => {
                setEvalRetrieval(value);
                setS3Checked(false);
              }}
            >
              <option value="">Selecciona una métrica…</option>
              <option value="recall-mrr">Recall@5 y MRR sobre los fragmentos recuperados</option>
              <option value="bleu">BLEU / ROUGE léxico contra respuestas largas</option>
              <option value="gpu-temp">Uso de GPU medio en el clúster de entrenamiento</option>
            </SelectField>

            <SelectField
              id={`${uid}-eval-gen`}
              label="2. Capa de generación y trazabilidad (¿responde solo con soporte real?)"
              answer="faithfulness-abstention"
              checked={s3Checked}
              value={evalGen}
              onChange={(value) => {
                setEvalGen(value);
                setS3Checked(false);
              }}
            >
              <option value="">Selecciona una métrica…</option>
              <option value="length">Longitud media en palabras de la respuesta</option>
              <option value="faithfulness-abstention">
                Faithfulness (fidelidad al contexto), precisión de citas y abstención correcta
              </option>
              <option value="clicks">Número de consultas totales por gestor al día</option>
            </SelectField>

            <SelectField
              id={`${uid}-eval-ops`}
              label="3. Capa de operación (¿cumple SLA con 20.000 consultas/día?)"
              answer="ttft-latency-cost"
              checked={s3Checked}
              value={evalOps}
              onChange={(value) => {
                setEvalOps(value);
                setS3Checked(false);
              }}
            >
              <option value="">Selecciona una métrica…</option>
              <option value="accuracy-train">Loss de entrenamiento del modelo base</option>
              <option value="ttft-latency-cost">
                TTFT p95 &lt; 1,5 s, latencia total p95 &lt; 5 s y coste medio por consulta
              </option>
              <option value="doc-count">Número total de PDFs almacenados en disco</option>
            </SelectField>
          </div>

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 3
          </button>

          {s3Checked ? (
            s3Done ? (
              <VerdictBanner tone="success" title="Paso 3 validado: Tríada de evaluación lista">
                Medir recuperación (Recall@5), generación (Faithfulness y abstención) y operación
                (TTFT/p95/coste) por separado permite diagnosticar fallos sin adivinar.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Revisa la correspondencia de métricas">
                Recuerda separar: Recall@5/MRR para recuperación, Faithfulness/citas/abstención para
                generación y TTFT/latencia p95/coste para operación.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {step === 3 ? (
        <form className={sim.form} onSubmit={submitStep4} noValidate>
          <div className={sim.stepHead}>
            <h4 className={sim.stepTitle}>Paso 4: guardrails en producción</h4>
            <p className={sim.stepPrompt}>
              Asigna una medida técnica concreta para mitigar los tres fallos críticos en
              producción.
            </p>
          </div>

          <div className={sim.selectGrid}>
            <SelectField
              id={`${uid}-g-pii`}
              label="Fallo 1: un gestor pega un DNI o IBAN de cliente en la consulta"
              answer="pii-filter-vpc"
              checked={s4Checked}
              value={guardPii}
              onChange={(value) => {
                setGuardPii(value);
                setS4Checked(false);
              }}
            >
              <option value="">Elige un guardrail…</option>
              <option value="pii-filter-vpc">
                Filtro previo determinista que bloquea/anonimiza PII + retención cero o VPC europea
              </option>
              <option value="prompt-warning">
                Pedir educadamente al gestor en el pie de página que no pegue datos personales
              </option>
            </SelectField>

            <SelectField
              id={`${uid}-g-stale`}
              label="Fallo 2: el buscador devuelve una circular de tarifas del mes pasado"
              answer="metadata-deprecate"
              checked={s4Checked}
              value={guardStale}
              onChange={(value) => {
                setGuardStale(value);
                setS4Checked(false);
              }}
            >
              <option value="">Elige un guardrail…</option>
              <option value="manual-delete">
                Borrar PDFs manualmente una vez al trimestre cuando alguien reporte un error
              </option>
              <option value="metadata-deprecate">
                Metadato obligatorio de vigencia y desactivación automática de versiones previas al
                publicar una nueva circular
              </option>
            </SelectField>

            <SelectField
              id={`${uid}-g-hall`}
              label="Fallo 3: el gestor pregunta algo que no consta en ningún documento"
              answer="reranker-threshold"
              checked={s4Checked}
              value={guardHallucination}
              onChange={(value) => {
                setGuardHallucination(value);
                setS4Checked(false);
              }}
            >
              <option value="">Elige un guardrail…</option>
              <option value="reranker-threshold">
                Umbral mínimo de confianza en el re-ranker → abstención explícita y escalado a
                soporte interno
              </option>
              <option value="higher-temp">
                Subir la temperatura del LLM para que redacte una respuesta más completa
              </option>
            </SelectField>
          </div>

          <button type="submit" className={sim.checkBtn}>
            Comprobar paso 4
          </button>

          {s4Checked ? (
            s4Done ? (
              <VerdictBanner
                tone="success"
                title="Paso 4 validado: Pipeline protegido de extremo a extremo"
              >
                Filtro PII determinista, control automático de vigencia y abstención por umbral de
                confianza cierran los tres riesgos principales.
              </VerdictBanner>
            ) : (
              <VerdictBanner tone="danger" title="Refuerza los guardrails técnicos">
                En entornos regulados no bastan avisos manuales: cada riesgo exige un control
                determinista en la ingesta, antes del LLM o sobre la confianza del re-ranker.
              </VerdictBanner>
            )
          ) : null}
        </form>
      ) : null}

      {isSummaryStep ? (
        <div className={sim.form}>
          <VerdictBanner tone="success" title="Arquitectura RAG completa validada">
            Tu diseño para Banca Iberia Digital cumple trazabilidad normativa, actualización
            semanal, latencia p95 y protección de datos personales.
          </VerdictBanner>

          <ul className={styles.blueprintList}>
            <li>
              <strong>Base:</strong> RAG versionado sobre los 4.500 documentos (sin fine-tuning para
              memorizar políticas cambiantes).
            </li>
            <li>
              <strong>Recuperación:</strong> troceado estructural de tablas + híbrido BM25/Dense +
              filtro de estado vigente + re-ranker top-20→top-5.
            </li>
            <li>
              <strong>Evaluación:</strong> golden set (150–300 preguntas) con Recall@5/MRR,
              Faithfulness/abstención y TTFT p95 &lt; 1,5 s.
            </li>
            <li>
              <strong>Guardrails:</strong> anonimización PII determinista antes del LLM, baja
              automática de versiones caducadas y abstención por umbral.
            </li>
          </ul>
        </div>
      ) : null}
    </InteractiveCaseShell>
  );
}
