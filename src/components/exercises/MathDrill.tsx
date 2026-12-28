"use client";

import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button, Tag } from "@/components/ui";
import {
  checkAnswer,
  DIFFICULTY_OPTIONS,
  DRILL_CATEGORIES,
  EMPTY_MATH_DRILL_RECORD,
  formatMathSprintShareText,
  formatSpanishNumber,
  generateNextQuestion,
  generateQuestion,
  loadMathDrillRecord,
  saveMathDrillRecord,
  updateMathDrillRecord,
  type CheckResult,
  type DrillDifficulty,
  type DrillMode,
  type DrillQuestion,
  type MathDrillRecord,
} from "@/lib/exercises/math-drill";
import { recordStudyActivity } from "@/lib/study/activity";
import styles from "./math-drill.module.css";

const SPRINT_DURATION = 60;
const DEFAULT_INITIAL_SEED = 101;

type Phase = "idle" | "answered" | "revealed";
type SprintState = "idle" | "running" | "finished";

type Stats = {
  correct: number;
  attempted: number;
  streak: number;
  bestStreak: number;
};

const EMPTY_STATS: Stats = {
  correct: 0,
  attempted: 0,
  streak: 0,
  bestStreak: 0,
};

function nextClientSeed(): number {
  return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0 || 1;
}

function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, totalSeconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatWithUnit(value: number, unit: string): string {
  const formatted = formatSpanishNumber(value);
  return `${formatted} ${unit}`;
}

function toleranceLabel(tolerancePct: number): string {
  if (tolerancePct <= 0.005) {
    return "Cálculo exacto (±0,5 %)";
  }
  return `Margen admitido: ±${formatSpanishNumber(tolerancePct * 100)} %`;
}

function verdictMeta(
  phase: Phase,
  result: CheckResult | null,
): {
  key: "exact" | "tolerance" | "close" | "wrong" | "revealed";
  tagTone: "success" | "neutral" | "danger" | "accent";
  tagLabel: string;
  headline: string;
} {
  if (phase === "revealed" || !result) {
    return {
      key: "revealed",
      tagTone: "accent",
      tagLabel: "Truco mostrado",
      headline: "Repasa el atajo y prueba con el siguiente ejercicio.",
    };
  }
  if (result.correct && !result.close) {
    return {
      key: "exact",
      tagTone: "success",
      tagLabel: "Exacto",
      headline: "Clavado.",
    };
  }
  if (result.correct && result.close) {
    return {
      key: "tolerance",
      tagTone: "success",
      tagLabel: "Dentro del margen",
      headline: "Aproximación válida en entrevista.",
    };
  }
  if (!result.correct && result.close) {
    return {
      key: "close",
      tagTone: "neutral",
      tagLabel: "Cerca",
      headline: "Te has quedado muy cerca, pero fuera del margen.",
    };
  }
  return {
    key: "wrong",
    tagTone: "danger",
    tagLabel: "No coincide",
    headline: "Revisa el atajo mental para el próximo intento.",
  };
}

function sprintFeedbackCopy(stats: Stats): string {
  if (stats.attempted === 0) {
    return "No has llegado a enviar ninguna respuesta. Prueba otra ronda o desactiva el reloj para practicar con calma.";
  }
  const pct = Math.round((stats.correct / stats.attempted) * 100);
  if (pct >= 80 && stats.correct >= 5) {
    return "Buen ritmo y precisión. Puedes subir la dificultad eligiendo una categoría concreta para pulir puntos débiles.";
  }
  if (pct >= 60) {
    return "Base sólida. Revisa los atajos mentales donde hayas dudado y repite el sprint para ganar velocidad.";
  }
  return "En cálculo mental prima la precisión antes que la prisa. Practica unos minutos sin reloj y vuelve al sprint.";
}

/**
 * Interactive zero-AI, zero-account case-math and finance mental calculation gym.
 * Uses a deterministic initial seed so SSR and hydration match with zero shift.
 */
export function MathDrill({ initialSeed = DEFAULT_INITIAL_SEED }: { initialSeed?: number }) {
  const inputId = useId();
  const errorId = useId();

  const cardRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const catRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const diffRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const focusTargetRef = useRef<"none" | "input" | "next" | "summary">("none");

  const [mode, setMode] = useState<DrillMode>("mixto");
  const [difficulty, setDifficulty] = useState<DrillDifficulty>("entrevista");
  const [question, setQuestion] = useState<DrillQuestion>(() =>
    generateQuestion("mixto", initialSeed),
  );
  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<CheckResult | null>(null);

  const [sessionStats, setSessionStats] = useState<Stats>(EMPTY_STATS);
  const [record, setRecord] = useState<MathDrillRecord>(EMPTY_MATH_DRILL_RECORD);
  const [sprintMode, setSprintMode] = useState(false);
  const [sprintState, setSprintState] = useState<SprintState>("idle");
  const [secondsLeft, setSecondsLeft] = useState(SPRINT_DURATION);
  const [sprintStats, setSprintStats] = useState<Stats>(EMPTY_STATS);
  const [shareState, setShareState] = useState<"idle" | "copied" | "failed">("idle");
  const [announcement, setAnnouncement] = useState("");

  // Hydrate personal record only after mount so SSR and initial render match cleanly.
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setRecord(loadMathDrillRecord());
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  // Manage focus after user-initiated transitions (never on initial page load).
  useEffect(() => {
    const target = focusTargetRef.current;
    if (target === "none") return;
    focusTargetRef.current = "none";

    if (target === "next") {
      cardRef.current?.querySelector<HTMLButtonElement>("[data-next-drill]")?.focus();
    } else if (target === "input") {
      inputRef.current?.focus();
    } else if (target === "summary") {
      cardRef.current?.querySelector<HTMLButtonElement>("[data-sprint-restart]")?.focus();
    }
  }, [phase, question.id, sprintState]);

  // Wall-clock 60 s sprint countdown (drift-free, pure state updates).
  useEffect(() => {
    if (!sprintMode || sprintState !== "running") return;

    const endAt = Date.now() + SPRINT_DURATION * 1000;
    let announcedTen = false;

    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (remaining <= 10 && remaining > 0 && !announcedTen) {
        announcedTen = true;
        setAnnouncement("Quedan 10 segundos en el sprint.");
      }
      if (remaining === 0) {
        window.clearInterval(timer);
        focusTargetRef.current = "summary";
        setSprintState("finished");
        setAnnouncement("Tiempo agotado. Sprint de 60 segundos completado.");
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [sprintMode, sprintState]);

  function resetQuestion(
    nextMode: DrillMode,
    nextDifficulty: DrillDifficulty,
    shouldFocusInput: boolean,
  ) {
    const next = generateNextQuestion(nextMode, question.id, nextClientSeed(), nextDifficulty);
    setQuestion(next);
    setInput("");
    setInputError(null);
    setResult(null);
    setPhase("idle");
    if (shouldFocusInput) {
      focusTargetRef.current = "input";
    }
  }

  function handleModeChange(nextMode: DrillMode) {
    setMode(nextMode);
    setShareState("idle");
    if (sprintMode && sprintState === "finished") {
      setSprintState("running");
      setSecondsLeft(SPRINT_DURATION);
      setSprintStats(EMPTY_STATS);
      setAnnouncement("Sprint de 60 segundos reiniciado.");
    }
    resetQuestion(nextMode, difficulty, false);
  }

  function handleDifficultyChange(nextDifficulty: DrillDifficulty) {
    setDifficulty(nextDifficulty);
    setShareState("idle");
    const label = DIFFICULTY_OPTIONS.find((d) => d.id === nextDifficulty)?.label ?? "Entrevista";
    setAnnouncement(`Dificultad cambiada a ${label}.`);
    resetQuestion(mode, nextDifficulty, false);
  }

  function handleDifficultyKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = DIFFICULTY_OPTIONS.length - 1;
    let nextIndex = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIndex = index === last ? 0 : index + 1;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIndex = index === 0 ? last : index - 1;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = last;
    }
    if (nextIndex < 0) return;
    e.preventDefault();
    const nextDiff = DIFFICULTY_OPTIONS[nextIndex];
    if (!nextDiff) return;
    handleDifficultyChange(nextDiff.id);
    diffRefs.current[nextIndex]?.focus();
  }

  function handleCategoryKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const last = DRILL_CATEGORIES.length - 1;
    let nextIndex = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIndex = index === last ? 0 : index + 1;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIndex = index === 0 ? last : index - 1;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = last;
    }
    if (nextIndex < 0) return;
    e.preventDefault();
    const nextCat = DRILL_CATEGORIES[nextIndex];
    if (!nextCat) return;
    handleModeChange(nextCat.id);
    catRefs.current[nextIndex]?.focus();
  }

  function handleToggleSprint() {
    setShareState("idle");
    if (sprintMode) {
      setSprintMode(false);
      setSprintState("idle");
      setSecondsLeft(SPRINT_DURATION);
      setAnnouncement("Modo sin reloj activado.");
      return;
    }
    setSprintMode(true);
    setSprintState("running");
    setSecondsLeft(SPRINT_DURATION);
    setSprintStats(EMPTY_STATS);
    setAnnouncement("Sprint de 60 segundos iniciado.");
    resetQuestion(mode, difficulty, true);
  }

  function handleRestartSprint() {
    setShareState("idle");
    setSprintMode(true);
    setSprintState("running");
    setSecondsLeft(SPRINT_DURATION);
    setSprintStats(EMPTY_STATS);
    setAnnouncement("Nuevo sprint de 60 segundos iniciado.");
    resetQuestion(mode, difficulty, true);
  }

  function handleExitSprint() {
    setShareState("idle");
    setSprintMode(false);
    setSprintState("idle");
    setSecondsLeft(SPRINT_DURATION);
    setAnnouncement("De vuelta al modo sin reloj.");
    resetQuestion(mode, difficulty, true);
  }

  function applyStatUpdate(prev: Stats, isCorrect: boolean): Stats {
    const streak = isCorrect ? prev.streak + 1 : 0;
    return {
      attempted: prev.attempted + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      streak,
      bestStreak: Math.max(prev.bestStreak, streak),
    };
  }

  function handleNext() {
    resetQuestion(mode, difficulty, true);
  }

  function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (phase !== "idle") {
      handleNext();
      return;
    }

    const graded = checkAnswer(question, input);
    if (!graded.valid) {
      setInputError("Escribe un número válido, por ejemplo 7,2 o 4.000.");
      inputRef.current?.focus();
      return;
    }

    setInputError(null);
    setResult(graded);
    setPhase("answered");

    const nextSession = applyStatUpdate(sessionStats, graded.correct);
    setSessionStats(nextSession);

    let nextSprintCorrect: number | undefined;
    if (sprintMode && sprintState === "running") {
      const nextSprint = applyStatUpdate(sprintStats, graded.correct);
      setSprintStats(nextSprint);
      nextSprintCorrect = nextSprint.correct;
    }

    setRecord((prev) => {
      const next = updateMathDrillRecord(prev, {
        attemptedDelta: 1,
        correctDelta: graded.correct ? 1 : 0,
        streak: nextSession.bestStreak,
        sprintScore: nextSprintCorrect,
      });
      saveMathDrillRecord(next);
      return next;
    });
    recordStudyActivity();

    focusTargetRef.current = "next";
  }

  function handleReveal() {
    if (phase !== "idle") return;
    setInputError(null);
    setResult(null);
    setPhase("revealed");
    setSessionStats((prev) => ({ ...prev, streak: 0 }));
    if (sprintMode && sprintState === "running") {
      setSprintStats((prev) => ({ ...prev, streak: 0 }));
    }
    focusTargetRef.current = "next";
  }

  const displayedStats = sprintMode ? sprintStats : sessionStats;
  const accuracyPct =
    displayedStats.attempted > 0
      ? Math.round((displayedStats.correct / displayedStats.attempted) * 100)
      : null;
  const sprintProgressPct = Math.max(0, Math.min(100, (secondsLeft / SPRINT_DURATION) * 100));
  const isUrgent = sprintMode && sprintState === "running" && secondsLeft <= 10;
  const feedback = verdictMeta(phase, result);
  const modeLabel = DRILL_CATEGORIES.find((c) => c.id === mode)?.label ?? "Mixto";
  const difficultyLabel =
    DIFFICULTY_OPTIONS.find((d) => d.id === difficulty)?.label ?? "Entrevista";
  const hasPersonalRecord = record.bestStreak > 0 || record.bestSprintScore > 0;
  const shareText = formatMathSprintShareText({
    correct: sprintStats.correct,
    attempted: sprintStats.attempted,
    bestStreak: sprintStats.bestStreak,
    modeLabel,
    difficultyLabel,
  });

  async function handleCopyShare() {
    try {
      await navigator.clipboard.writeText(shareText);
      setShareState("copied");
      setAnnouncement("Resultado del sprint copiado al portapapeles.");
    } catch {
      setShareState("failed");
      setAnnouncement("No se ha podido copiar al portapapeles.");
    }
  }

  return (
    <div ref={cardRef} className={styles.card} data-testid="math-drill">
      {sprintMode ? (
        <div className={styles.sprintTrack} aria-hidden="true">
          <span
            className={styles.sprintFill}
            data-urgent={isUrgent ? "true" : undefined}
            style={{ width: `${sprintProgressPct}%` }}
          />
        </div>
      ) : null}

      <div className={styles.toolbar}>
        <div role="radiogroup" aria-label="Categoría de ejercicio" className={styles.categories}>
          {DRILL_CATEGORIES.map((cat, index) => {
            const active = mode === cat.id;
            return (
              <button
                key={cat.id}
                ref={(el) => {
                  catRefs.current[index] = el;
                }}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                className={styles.catBtn}
                onClick={() => handleModeChange(cat.id)}
                onKeyDown={(e) => handleCategoryKeyDown(e, index)}
              >
                {cat.label}
              </button>
            );
          })}
        </div>

        <div className={styles.rightControls}>
          <div role="radiogroup" aria-label="Dificultad" className={styles.difficultyGroup}>
            {DIFFICULTY_OPTIONS.map((opt, index) => {
              const active = difficulty === opt.id;
              return (
                <button
                  key={opt.id}
                  ref={(el) => {
                    diffRefs.current[index] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  tabIndex={active ? 0 : -1}
                  className={styles.diffBtn}
                  onClick={() => handleDifficultyChange(opt.id)}
                  onKeyDown={(e) => handleDifficultyKeyDown(e, index)}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            className={styles.sprintToggle}
            aria-pressed={sprintMode}
            onClick={handleToggleSprint}
          >
            <span className={styles.sprintDot} aria-hidden="true" />
            Sprint 60 s
          </button>
        </div>
      </div>

      <dl className={styles.telemetry} aria-label="Progreso de la sesión">
        <div className={styles.metric}>
          <dt className={styles.metricLabel}>Racha</dt>
          <dd className={styles.metricValue} data-testid="drill-streak">
            {displayedStats.streak}
          </dd>
        </div>
        <div className={styles.metric}>
          <dt className={styles.metricLabel}>Aciertos</dt>
          <dd className={styles.metricValue} data-testid="drill-score">
            {displayedStats.correct} / {displayedStats.attempted}
          </dd>
        </div>
        <div className={styles.metric}>
          <dt className={styles.metricLabel}>Mejor racha</dt>
          <dd className={styles.metricValue} data-testid="drill-best-streak">
            {displayedStats.bestStreak}
          </dd>
        </div>
        {hasPersonalRecord ? (
          <div className={styles.metric}>
            <dt className={styles.metricLabel}>Récord personal</dt>
            <dd
              className={styles.metricValue}
              data-tone="accent"
              data-testid="drill-personal-record"
            >
              {record.bestSprintScore > 0
                ? `${record.bestStreak} racha / ${record.bestSprintScore} sprint`
                : `${record.bestStreak} racha`}
            </dd>
          </div>
        ) : null}
        {sprintMode ? (
          <div className={styles.metric}>
            <dt className={styles.metricLabel}>Tiempo</dt>
            <dd
              className={styles.metricValue}
              data-tone={isUrgent ? "urgent" : "accent"}
              data-testid="drill-timer"
            >
              {formatClock(secondsLeft)}
            </dd>
          </div>
        ) : null}
      </dl>

      <div className={styles.srOnly} role="status" aria-live="polite">
        {announcement}
      </div>

      {sprintMode && sprintState === "finished" ? (
        <div className={styles.summary} data-testid="sprint-summary">
          <div className={styles.summaryHead}>
            <Tag tone="accent" variant="mono">
              Sprint completado
            </Tag>
            <h3 className={styles.summaryTitle}>60 segundos terminados</h3>
            <p className={styles.summaryText}>{sprintFeedbackCopy(sprintStats)}</p>
          </div>

          <dl className={styles.summaryGrid}>
            <div className={styles.summaryStat}>
              <dt>Aciertos</dt>
              <dd>
                {sprintStats.correct} / {sprintStats.attempted}
              </dd>
            </div>
            <div className={styles.summaryStat}>
              <dt>Precisión</dt>
              <dd>{accuracyPct !== null ? `${accuracyPct} %` : "0 %"}</dd>
            </div>
            <div className={styles.summaryStat}>
              <dt>Mejor racha</dt>
              <dd>{sprintStats.bestStreak}</dd>
            </div>
          </dl>

          <div className={styles.shareBox} data-testid="math-share-card">
            <p className={styles.shareLabel}>Comparte tu resultado sin rastreo ni cookies</p>
            <p className={styles.sharePreview}>{shareText}</p>
          </div>

          <div className={styles.actions}>
            <Button type="button" variant="primary" onClick={handleCopyShare}>
              Copiar resultado
            </Button>
            <Button variant="secondary" data-sprint-restart="true" onClick={handleRestartSprint}>
              Repetir sprint de 60 s
            </Button>
            <Button variant="ghost" onClick={handleExitSprint}>
              Volver al modo sin reloj
            </Button>
          </div>
          {shareState === "copied" ? (
            <p className={styles.shareFeedback} role="status">
              Resultado copiado. Listo para pegar donde quieras.
            </p>
          ) : shareState === "failed" ? (
            <p className={styles.shareFeedback} role="status">
              No hemos podido acceder al portapapeles; puedes copiar el texto de arriba manualmente.
            </p>
          ) : null}
        </div>
      ) : (
        <div className={styles.stage}>
          <div className={styles.meta}>
            <Tag tone="accent" variant="mono">
              {question.categoryLabel}
            </Tag>
            <span className={styles.tolerance}>{toleranceLabel(question.tolerancePct)}</span>
          </div>

          <p className={styles.prompt} data-testid="drill-prompt">
            {question.prompt}
          </p>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <label htmlFor={inputId} className={styles.label}>
              Tu respuesta (en {question.unit})
            </label>

            <div className={styles.answerRow}>
              <div className={styles.inputShell} data-invalid={inputError ? "true" : undefined}>
                <input
                  ref={inputRef}
                  id={inputId}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="Ej. 7,2"
                  className={styles.input}
                  value={input}
                  disabled={phase !== "idle"}
                  aria-invalid={inputError ? "true" : undefined}
                  aria-describedby={inputError ? errorId : undefined}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (inputError) setInputError(null);
                  }}
                />
                <span className={styles.unit} aria-hidden="true">
                  {question.unit}
                </span>
              </div>

              {phase === "idle" ? (
                <Button type="submit" variant="primary">
                  Comprobar
                </Button>
              ) : null}
            </div>

            {inputError ? (
              <p id={errorId} className={styles.error} role="alert">
                {inputError}
              </p>
            ) : null}

            {phase === "idle" ? (
              <div className={styles.actions}>
                <Button type="button" variant="ghost" onClick={handleReveal}>
                  Ver truco sin responder
                </Button>
              </div>
            ) : null}
          </form>

          {phase !== "idle" ? (
            <div
              className={styles.feedback}
              data-verdict={feedback.key}
              role="status"
              aria-live="polite"
              data-testid="drill-feedback"
            >
              <div className={styles.feedbackHead}>
                <div className={styles.verdictRow}>
                  <Tag tone={feedback.tagTone} variant="outline">
                    {feedback.tagLabel}
                  </Tag>
                  <p className={styles.verdict}>{feedback.headline}</p>
                </div>
                <p className={styles.exactBadge} data-testid="drill-exact">
                  Resultado: {formatWithUnit(question.exactAnswer, question.unit)}
                </p>
              </div>

              {phase === "answered" && result?.userValue !== null && result ? (
                <p className={styles.userCompare}>
                  Tu respuesta: {formatWithUnit(result.userValue, question.unit)}
                  {result.diffPct && result.diffPct > 1e-6
                    ? ` (diferencia del ${formatSpanishNumber(result.diffPct * 100, 1)} %).`
                    : "."}
                </p>
              ) : null}

              <div className={styles.shortcutBox}>
                <p className={styles.shortcutTitle}>Truco de cálculo mental</p>
                <p className={styles.shortcutText}>{question.shortcut}</p>
                <p className={styles.formula}>Fórmula: {question.formula}</p>
              </div>

              <div className={styles.nextRow}>
                <Button type="button" variant="primary" data-next-drill="true" onClick={handleNext}>
                  Siguiente ejercicio
                </Button>
                <p className={styles.keyHint}>
                  Pulsa <kbd className={styles.kbd}>Intro</kbd> para pasar al siguiente
                </p>
              </div>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}
