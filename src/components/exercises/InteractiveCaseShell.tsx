"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Tag } from "@/components/ui/Tag";
import { useFocusOnTransition } from "@/lib/a11y/focus";
import {
  getDoneExercisesSnapshot,
  markExerciseDone,
  splitDoneExercisesSnapshot,
  subscribeExerciseDone,
} from "@/lib/exercises/simulators";
import { SIMULATOR_NOTES_MAX } from "@/lib/exercises/simulator-draft";
import {
  clearSimulatorDraft,
  saveSimulatorDraft,
  useSimulatorDraft,
} from "@/lib/exercises/use-simulator-draft";
import { formatClock } from "@/lib/practice/timer";
import { useStopwatch } from "@/lib/practice/use-stopwatch";
import styles from "./interactive-case.module.css";

export type SimulatorStepMeta = {
  id: string;
  label: string;
};

export type CaseShellDraftConfig<TPayload = Record<string, unknown>> = {
  /** Current serializable simulator state (answers, selections, validation flags). */
  payload: TPayload;
  /** True when the candidate has entered any answer, selection, or advanced past step 0. */
  hasProgress: boolean;
  /** Validates a parsed payload loaded from sessionStorage. Returns null if invalid. */
  validatePayload: (raw: unknown) => TPayload | null;
  /** Restores step and simulator payload when the candidate chooses "Reanudar sesión". */
  onRestore: (step: number, payload: TPayload) => void;
};

type InteractiveCaseShellProps<TPayload = Record<string, unknown>> = {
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
  draft?: CaseShellDraftConfig<TPayload>;
  visual?: ReactNode;
  statusAnnouncement?: string;
  children: ReactNode;
};

const EMPTY_SERVER_SNAPSHOT = "";

/**
 * Reusable editorial container for industry interactive simulators.
 * Handles step progress, accessible step pills, drift-free stopwatch, local scratchpad,
 * tab-scoped draft recovery, local completion persistence, copyable result summary, and reset controls.
 */
export function InteractiveCaseShell<TPayload = Record<string, unknown>>({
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
  draft,
  visual,
  statusAnnouncement,
  children,
}: InteractiveCaseShellProps<TPayload>) {
  const uid = useId();
  const notesPanelId = `${uid}-notes-panel`;
  const notesInputId = `${uid}-notes-input`;
  const notesHintId = `${uid}-notes-hint`;

  const doneSnapshot = useSyncExternalStore(
    subscribeExerciseDone,
    getDoneExercisesSnapshot,
    () => EMPTY_SERVER_SNAPSHOT,
  );
  const isDoneLocally = splitDoneExercisesSnapshot(doneSnapshot).includes(industrySlug);

  const maxStep = Math.max(0, steps.length - 1);
  const storedDraft = useSimulatorDraft(industrySlug, maxStep, draft?.validatePayload);

  const clock = useStopwatch();
  const { read: readClock } = clock;
  const pausedByUserRef = useRef(false);
  const [notes, setNotes] = useState("");
  const [notesOpen, setNotesOpen] = useState(false);
  const [recoveryDismissed, setRecoveryDismissed] = useState(false);
  const [copyStatus, setCopyStatus] = useState<string>("");
  const [resetCount, setResetCount] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  const showRecoveryBanner = Boolean(draft && storedDraft && !recoveryDismissed);
  const hasAnyProgress = Boolean(draft?.hasProgress || notes.trim().length > 0 || currentStep > 0);
  const shouldWarnUnload = !isSummaryStep && !showRecoveryBanner && hasAnyProgress;

  useFocusOnTransition(`${currentStep}-${resetCount}`, bodyRef, { preventScroll: true });

  useEffect(() => {
    if (isSummaryStep) {
      markExerciseDone(industrySlug);
    }
  }, [industrySlug, isSummaryStep]);

  // Auto-save tab-scoped draft whenever active simulator state, step, or notes change.
  const latestDraftRef = useRef<{
    industrySlug: string;
    currentStep: number;
    notes: string;
    payload: TPayload | undefined;
    canPersist: boolean;
  }>({
    industrySlug,
    currentStep,
    notes,
    payload: draft?.payload,
    canPersist: false,
  });

  useEffect(() => {
    const canPersist = Boolean(draft && !showRecoveryBanner && hasAnyProgress);
    latestDraftRef.current = {
      industrySlug,
      currentStep,
      notes,
      payload: draft?.payload,
      canPersist,
    };
    if (canPersist && draft) {
      saveSimulatorDraft(industrySlug, {
        currentStep,
        seconds: readClock(),
        notes,
        payload: draft.payload,
      });
    }
  }, [industrySlug, currentStep, notes, draft, showRecoveryBanner, hasAnyProgress, readClock]);

  // Flush the latest elapsed seconds when the tab hides or unloads.
  useEffect(() => {
    const flushDraft = () => {
      const latest = latestDraftRef.current;
      if (!latest.canPersist || latest.payload === undefined) return;
      saveSimulatorDraft(latest.industrySlug, {
        currentStep: latest.currentStep,
        seconds: readClock(),
        notes: latest.notes,
        payload: latest.payload,
      });
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") flushDraft();
    };
    window.addEventListener("pagehide", flushDraft);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("pagehide", flushDraft);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [readClock]);

  // Warn before reloading or leaving mid-case with unsaved progress.
  useEffect(() => {
    if (!shouldWarnUnload) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [shouldWarnUnload]);

  const totalWorkSteps = Math.max(1, steps.length - 1);
  const doneWorkSteps = completedSteps.slice(0, totalWorkSteps).filter(Boolean).length;
  const allWorkDone = doneWorkSteps >= totalWorkSteps;
  const progressPct = isSummaryStep
    ? 100
    : Math.round(((doneWorkSteps + (currentStep > 0 ? 0.2 : 0.1)) / totalWorkSteps) * 90);

  function ensureTimerStarted() {
    if (isSummaryStep || clock.running || pausedByUserRef.current) return;
    if (clock.read() > 0) {
      clock.resume();
    } else {
      clock.start();
    }
  }

  function handleBodyInteraction() {
    if (showRecoveryBanner) {
      setRecoveryDismissed(true);
    }
    ensureTimerStarted();
  }

  function handleShellStepChange(nextStep: number) {
    if (showRecoveryBanner) {
      setRecoveryDismissed(true);
    }
    if (nextStep === steps.length - 1) {
      clock.stop();
    } else {
      ensureTimerStarted();
    }
    onStepChange(nextStep);
  }

  function handleClockToggle() {
    if (isSummaryStep) return;
    if (clock.running) {
      const pausedAt = clock.pause();
      pausedByUserRef.current = true;
      if (draft && !showRecoveryBanner && hasAnyProgress) {
        saveSimulatorDraft(industrySlug, {
          currentStep,
          seconds: pausedAt,
          notes,
          payload: draft.payload,
        });
      }
    } else {
      pausedByUserRef.current = false;
      clock.resume();
    }
  }

  function handleNotesChange(nextNotes: string) {
    if (showRecoveryBanner) {
      setRecoveryDismissed(true);
    }
    ensureTimerStarted();
    setNotes(nextNotes.slice(0, SIMULATOR_NOTES_MAX));
  }

  function handleResumeDraft() {
    if (!draft || !storedDraft) return;
    setRecoveryDismissed(true);
    setNotes(storedDraft.notes);
    if (storedDraft.notes.trim().length > 0) {
      setNotesOpen(true);
    }
    clock.restore(storedDraft.seconds);
    pausedByUserRef.current = true;
    draft.onRestore(storedDraft.currentStep, storedDraft.payload);
  }

  function handleDiscardDraft() {
    setRecoveryDismissed(true);
    clearSimulatorDraft(industrySlug);
    setNotes("");
    setNotesOpen(false);
    setCopyStatus("");
    clock.reset();
    pausedByUserRef.current = false;
    setResetCount((n) => n + 1);
    onReset();
  }

  async function handleCopySummary() {
    const elapsedLine = `- Tiempo empleado: ${formatClock(clock.read())}`;
    const fullSummary = summaryText ? `${summaryText}\n${elapsedLine}` : elapsedLine;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(fullSummary);
        setCopyStatus("Resumen copiado al portapapeles.");
      } else {
        setCopyStatus("No se pudo acceder al portapapeles en este navegador.");
      }
    } catch {
      setCopyStatus("No se pudo copiar el resumen. Puedes seleccionarlo manualmente.");
    }
  }

  function handleReset() {
    setRecoveryDismissed(true);
    clearSimulatorDraft(industrySlug);
    setNotes("");
    setNotesOpen(false);
    setCopyStatus("");
    clock.reset();
    pausedByUserRef.current = false;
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

      <div className={styles.sessionBar}>
        <div className={styles.clockGroup}>
          <span role="timer" aria-label="Tiempo de práctica" className={styles.clockTime}>
            {formatClock(clock.seconds)}
          </span>
          {isSummaryStep ? (
            <span className={styles.clockFinal}>Tiempo final</span>
          ) : (
            <button type="button" className={styles.toolbarBtn} onClick={handleClockToggle}>
              {clock.running
                ? "Pausar cronómetro"
                : clock.seconds > 0
                  ? "Reanudar cronómetro"
                  : "Iniciar cronómetro"}
            </button>
          )}
        </div>

        <button
          type="button"
          className={styles.toolbarBtn}
          aria-expanded={notesOpen}
          aria-controls={notesPanelId}
          onClick={() => setNotesOpen((open) => !open)}
        >
          {notes.trim().length > 0 ? "Notas rápidas (con apuntes)" : "Notas rápidas"}
        </button>
      </div>

      {notesOpen ? (
        <div id={notesPanelId} className={styles.notesPanel}>
          <div className={styles.notesHeader}>
            <label htmlFor={notesInputId} className={styles.notesLabel}>
              Notas rápidas
            </label>
            <span className={styles.notesCount} aria-hidden="true">
              {notes.length.toLocaleString("es-ES")} / {SIMULATOR_NOTES_MAX.toLocaleString("es-ES")}
            </span>
          </div>
          <textarea
            id={notesInputId}
            className={styles.notesTextarea}
            value={notes}
            maxLength={SIMULATOR_NOTES_MAX}
            rows={4}
            placeholder="Estructura, supuestos, cálculos rápidos…"
            aria-describedby={notesHintId}
            onChange={(e) => handleNotesChange(e.target.value)}
          />
          <p id={notesHintId} className={styles.notesHint}>
            Solo se guardan temporalmente en esta pestaña y se borran al cerrarla.
          </p>
        </div>
      ) : null}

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
                  onClick={() => handleShellStepChange(index)}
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

      {showRecoveryBanner && storedDraft ? (
        <div className={styles.recoveryBanner} role="region" aria-label="Recuperar sesión anterior">
          <div className={styles.recoveryHead}>
            <Tag tone="accent" variant="mono">
              Borrador guardado
            </Tag>
            <p className={styles.recoveryTitle}>Tienes una sesión sin terminar</p>
          </div>
          <p className={styles.recoveryCopy}>
            Guardado en{" "}
            {steps[storedDraft.currentStep]?.label ?? `paso ${storedDraft.currentStep + 1}`}, tiempo{" "}
            {formatClock(storedDraft.seconds)}
            {storedDraft.notes.trim() ? ", con notas rápidas" : ""}. Puedes reanudarla donde la
            dejaste (el cronómetro empezará en pausa) o empezar de cero.
          </p>
          <div className={styles.recoveryActions}>
            <button type="button" className={styles.btnPrimary} onClick={handleResumeDraft}>
              Reanudar sesión
            </button>
            <button type="button" className={styles.btnGhost} onClick={handleDiscardDraft}>
              Empezar de cero
            </button>
          </div>
        </div>
      ) : null}

      <div className={styles.workspace}>
        {visual ? <div className={styles.visualPanel}>{visual}</div> : null}
        <div
          className={styles.body}
          ref={bodyRef}
          tabIndex={-1}
          role="region"
          aria-label={steps[currentStep]?.label || undefined}
          onInputCapture={handleBodyInteraction}
          onChangeCapture={handleBodyInteraction}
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
              onClick={() => handleShellStepChange(currentStep - 1)}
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
              onClick={() => handleShellStepChange(currentStep + 1)}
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
        {clock.announcement}
      </p>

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
