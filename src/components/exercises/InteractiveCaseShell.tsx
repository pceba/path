"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Tag } from "@/components/ui/Tag";
import { useFocusOnTransition } from "@/lib/a11y/focus";
import {
  getDoneExercisesSnapshot,
  markExerciseDone,
  splitDoneExercisesSnapshot,
  subscribeExerciseDone,
} from "@/lib/exercises/simulators";
import styles from "./interactive-case.module.css";

export type SimulatorStepMeta = {
  id: string;
  label: string;
};

type InteractiveCaseShellProps = {
  industrySlug: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  steps: readonly SimulatorStepMeta[];
  currentStep: number;
  completedSteps: readonly boolean[];
  onStepChange: (stepIndex: number) => void;
  canNext: boolean;
  isSummaryStep: boolean;
  summaryText: string;
  onReset: () => void;
  visual?: ReactNode;
  statusAnnouncement?: string;
  children: ReactNode;
};

const EMPTY_SERVER_SNAPSHOT = "";

/**
 * Reusable editorial container for industry interactive simulators.
 * Handles step progress, accessible step pills, local completion persistence,
 * zero-tracking copyable result summary, and reset controls.
 */
export function InteractiveCaseShell({
  industrySlug,
  eyebrow = "Simulador interactivo (datos ficticios)",
  title,
  subtitle,
  steps,
  currentStep,
  completedSteps,
  onStepChange,
  canNext,
  isSummaryStep,
  summaryText,
  onReset,
  visual,
  statusAnnouncement,
  children,
}: InteractiveCaseShellProps) {
  const doneSnapshot = useSyncExternalStore(
    subscribeExerciseDone,
    getDoneExercisesSnapshot,
    () => EMPTY_SERVER_SNAPSHOT,
  );
  const isDoneLocally = splitDoneExercisesSnapshot(doneSnapshot).includes(industrySlug);

  const [copyStatus, setCopyStatus] = useState<string>("");
  const [resetCount, setResetCount] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  useFocusOnTransition(`${currentStep}-${resetCount}`, bodyRef, { preventScroll: true });

  useEffect(() => {
    if (isSummaryStep) {
      markExerciseDone(industrySlug);
    }
  }, [industrySlug, isSummaryStep]);

  const totalWorkSteps = Math.max(1, steps.length - 1);
  const doneWorkSteps = completedSteps.slice(0, totalWorkSteps).filter(Boolean).length;
  const allWorkDone = doneWorkSteps >= totalWorkSteps;
  const progressPct = isSummaryStep
    ? 100
    : Math.round(((doneWorkSteps + (currentStep > 0 ? 0.2 : 0.1)) / totalWorkSteps) * 90);

  async function handleCopySummary() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
        setCopyStatus("Resumen copiado al portapapeles.");
      } else {
        setCopyStatus("No se pudo acceder al portapapeles en este navegador.");
      }
    } catch {
      setCopyStatus("No se pudo copiar el resumen. Puedes seleccionarlo manualmente.");
    }
  }

  function handleReset() {
    setCopyStatus("");
    setResetCount((n) => n + 1);
    onReset();
  }

  return (
    <section className={styles.shell} aria-label={title}>
      <div className={styles.progressTrack} aria-hidden="true">
        <span
          className={styles.progressFill}
          style={{ width: `${Math.min(100, Math.max(8, progressPct))}%` }}
        />
      </div>

      <header className={styles.header}>
        <div className={styles.headerTop}>
          <p className={styles.eyebrow}>{eyebrow}</p>
          {isDoneLocally ? (
            <Tag tone="success" variant="outline">
              Completado en este navegador
            </Tag>
          ) : null}
        </div>
        <h3 className={styles.title}>{title}</h3>
        {subtitle ? <p className={styles.subtitle}>{subtitle}</p> : null}
      </header>

      <nav aria-label={`Pasos de ${title}`}>
        <ol className={styles.stepsNav}>
          {steps.map((step, index) => {
            const isSummaryPill = index === steps.length - 1;
            const isStepDone = isSummaryPill
              ? isSummaryStep || isDoneLocally
              : Boolean(completedSteps[index]);
            const isDisabled = isSummaryPill && !allWorkDone && !isSummaryStep && !isDoneLocally;

            return (
              <li key={step.id}>
                <button
                  type="button"
                  className={styles.stepBtn}
                  aria-current={index === currentStep ? "step" : undefined}
                  data-done={isStepDone ? "true" : undefined}
                  disabled={isDisabled}
                  onClick={() => onStepChange(index)}
                >
                  {isStepDone ? (
                    <span className={styles.stepCheck} aria-hidden="true">
                      ✓
                    </span>
                  ) : null}
                  <span>{step.label}</span>
                  {isStepDone ? <span className="sr-only"> (completado)</span> : null}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <div className={styles.workspace}>
        {visual ? <div className={styles.visualPanel}>{visual}</div> : null}
        <div
          className={styles.body}
          ref={bodyRef}
          tabIndex={-1}
          role="region"
          aria-label={steps[currentStep]?.label || undefined}
        >
          {children}
        </div>
      </div>

      <div className={styles.footer}>
        <div className={styles.footerGroup}>
          {currentStep > 0 ? (
            <button
              type="button"
              className={styles.btnGhost}
              onClick={() => onStepChange(currentStep - 1)}
            >
              Atrás
            </button>
          ) : null}
          <button type="button" className={styles.btnGhost} onClick={handleReset}>
            Reiniciar
          </button>
        </div>

        <div className={styles.footerGroup}>
          {isSummaryStep ? (
            <button type="button" className={styles.btnPrimary} onClick={handleCopySummary}>
              Copiar resumen
            </button>
          ) : (
            <button
              type="button"
              className={styles.btnPrimary}
              disabled={!canNext}
              onClick={() => onStepChange(currentStep + 1)}
            >
              {currentStep === steps.length - 2 ? "Ver resumen" : "Siguiente paso"}
            </button>
          )}
        </div>
      </div>

      {copyStatus ? (
        <p role="status" className={styles.copyNote}>
          {copyStatus}
        </p>
      ) : null}

      <p role="status" className="sr-only">
        {statusAnnouncement ?? ""}
      </p>
    </section>
  );
}

/** Semantic verdict callout used inside interactive simulator steps. */
export function VerdictBanner({
  tone,
  title,
  children,
}: {
  tone: "success" | "danger" | "info";
  title: string;
  children: ReactNode;
}) {
  return (
    <div role="status" className={styles.verdict} data-tone={tone}>
      <p className={styles.verdictTitle}>{title}</p>
      <p className={styles.verdictBody}>{children}</p>
    </div>
  );
}
