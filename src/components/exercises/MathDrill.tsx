"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type SubmitEvent,
} from "react";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { nextRovingIndex } from "@/lib/a11y/focus";
import { useHydrated } from "@/lib/browser/use-hydrated";
import {
  CATEGORY_LABELS,
  checkAnswer,
  clampQuestionElapsedMs,
  computeAveragePaceSeconds,
  DIFFICULTY_OPTIONS,
  DRILL_CATEGORIES,
  EMPTY_MATH_DRILL_RECORD,
  findWeakestSprintCategory,
  formatMathSprintShareText,
  formatPaceSeconds,
  formatSpanishNumber,
  generateNextQuestion,
  generateQuestion,
  isDrillCategory,
  loadMathDrillRecord,
  saveMathDrillRecord,
  sortSprintAttemptsForReview,
  updateMathDrillRecord,
  type CheckResult,
  type DrillCategory,
  type DrillDifficulty,
  type DrillMode,
  type DrillQuestion,
  type MathDrillRecord,
  type SprintAttempt,
  type SprintAttemptVerdict,
} from "@/lib/exercises/math-drill";
import { recordStudyActivity } from "@/lib/study/activity";
import { DrillSummary } from "./DrillSummary";
import drill from "./drill.module.css";
import styles from "./math-drill.module.css";

const SPRINT_DURATION = 60;
const DEFAULT_INITIAL_SEED = 101;
const TRACKED_CATEGORIES: readonly DrillCategory[] = [
  "margenes",
  "crecimiento",
  "breakeven",
  "estimacion",
];

type Phase = "idle" | "answered" | "revealed";
type SprintState = "idle" | "running" | "finished";
type ReviewFilter = "all" | "missed";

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

function measureElapsedMs(startedAt: number | null): number {
  if (startedAt === null) return 0;
  return clampQuestionElapsedMs(Date.now() - startedAt);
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
    return "Base sólida. Revisa los atajos mentales donde hayas dudado y repite el contrarreloj para ganar velocidad.";
  }
  return "En cálculo mental prima la precisión antes que la prisa. Practica unos minutos sin reloj y vuelve al contrarreloj.";
}

function verdictTagMeta(verdict: SprintAttemptVerdict): {
  tone: "success" | "neutral" | "danger" | "accent";
  label: string;
} {
  switch (verdict) {
    case "exact":
      return { tone: "success", label: "Exacto" };
    case "tolerance":
      return { tone: "success", label: "Dentro del margen" };
    case "close":
      return { tone: "neutral", label: "Cerca" };
    case "wrong":
      return { tone: "danger", label: "No coincide" };
    case "revealed":
      return { tone: "accent", label: "Truco mostrado" };
  }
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
  const questionStartedAtRef = useRef<number | null>(null);

  const hydrated = useHydrated();
  const initialQueryCategory = useMemo<DrillCategory | null>(() => {
    if (!hydrated || typeof window === "undefined") return null;
    const raw = new URLSearchParams(window.location.search).get("categoria");
    return isDrillCategory(raw) ? raw : null;
  }, [hydrated]);

  const [modeOverride, setModeOverride] = useState<DrillMode | null>(null);
  const mode: DrillMode = modeOverride ?? initialQueryCategory ?? "mixto";

  const [difficulty, setDifficulty] = useState<DrillDifficulty>("entrevista");
  const [questionOverride, setQuestionOverride] = useState<DrillQuestion | null>(null);
  const initialQuestion = useMemo(
    () => generateQuestion(initialQueryCategory ?? "mixto", initialSeed),
    [initialQueryCategory, initialSeed],
  );
  const question = questionOverride ?? initialQuestion;

  const [input, setInput] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [result, setResult] = useState<CheckResult | null>(null);

  const [sessionStats, setSessionStats] = useState<Stats>(EMPTY_STATS);
  const [recordOverride, setRecordOverride] = useState<MathDrillRecord | null>(null);
  const initialRecord = useMemo(
    () => (hydrated ? loadMathDrillRecord() : EMPTY_MATH_DRILL_RECORD),
    [hydrated],
  );
  const record = recordOverride ?? initialRecord;
  const [sprintMode, setSprintMode] = useState(false);
  const [sprintState, setSprintState] = useState<SprintState>("idle");
  const [secondsLeft, setSecondsLeft] = useState(SPRINT_DURATION);
  const [sprintStats, setSprintStats] = useState<Stats>(EMPTY_STATS);
  const [sprintAttempts, setSprintAttempts] = useState<SprintAttempt[]>([]);
  const [reviewFilter, setReviewFilter] = useState<ReviewFilter>("all");
  const [announcement, setAnnouncement] = useState("");

  useEffect(() => {
    questionStartedAtRef.current = Date.now();
  }, [question.id, sprintMode, sprintState]);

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
        setAnnouncement("Quedan 10 segundos en el contrarreloj.");
      }
      if (remaining === 0) {
        window.clearInterval(timer);
        focusTargetRef.current = "summary";
        setSprintState("finished");
        setAnnouncement("Tiempo agotado. Contrarreloj de 60 segundos completado.");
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
    setQuestionOverride(next);
    setInput("");
    setInputError(null);
    setResult(null);
    setPhase("idle");
    if (shouldFocusInput) {
      focusTargetRef.current = "input";
    }
  }

  function clearSprintLog() {
    setSprintAttempts([]);
    setReviewFilter("all");
  }

  function handleModeChange(nextMode: DrillMode) {
    setModeOverride(nextMode);
    clearSprintLog();
    if (sprintMode && sprintState === "finished") {
      setSprintState("running");
      setSecondsLeft(SPRINT_DURATION);
      setSprintStats(EMPTY_STATS);
      setAnnouncement("Contrarreloj de 60 segundos reiniciado.");
    }
    resetQuestion(nextMode, difficulty, false);
  }

  function handleDifficultyChange(nextDifficulty: DrillDifficulty) {
    setDifficulty(nextDifficulty);
    const label = DIFFICULTY_OPTIONS.find((d) => d.id === nextDifficulty)?.label ?? "Entrevista";
    setAnnouncement(`Dificultad cambiada a ${label}.`);
    resetQuestion(mode, nextDifficulty, false);
  }

  function handleDifficultyKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const nextIndex = nextRovingIndex(e.key, index, DIFFICULTY_OPTIONS.length);
    if (nextIndex === null) return;
    e.preventDefault();
    const nextDiff = DIFFICULTY_OPTIONS[nextIndex];
    if (!nextDiff) return;
    handleDifficultyChange(nextDiff.id);
    diffRefs.current[nextIndex]?.focus();
  }

  function handleCategoryKeyDown(e: KeyboardEvent<HTMLButtonElement>, index: number) {
    const nextIndex = nextRovingIndex(e.key, index, DRILL_CATEGORIES.length);
    if (nextIndex === null) return;
    e.preventDefault();
    const nextCat = DRILL_CATEGORIES[nextIndex];
    if (!nextCat) return;
    handleModeChange(nextCat.id);
    catRefs.current[nextIndex]?.focus();
  }

  function handleToggleSprint() {
    clearSprintLog();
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
    setAnnouncement("Contrarreloj de 60 segundos iniciado.");
    resetQuestion(mode, difficulty, true);
  }

  function handleRestartSprint() {
    clearSprintLog();
    setSprintMode(true);
    setSprintState("running");
    setSecondsLeft(SPRINT_DURATION);
    setSprintStats(EMPTY_STATS);
    setAnnouncement("Nuevo contrarreloj de 60 segundos iniciado.");
    resetQuestion(mode, difficulty, true);
  }

  function handleExitSprint() {
    clearSprintLog();
    setSprintMode(false);
    setSprintState("idle");
    setSecondsLeft(SPRINT_DURATION);
    setAnnouncement("De vuelta al modo sin reloj.");
    resetQuestion(mode, difficulty, true);
  }

  function handlePracticeWeakestCategory(category: DrillCategory) {
    clearSprintLog();
    setModeOverride(category);
    setSprintMode(false);
    setSprintState("idle");
    setSecondsLeft(SPRINT_DURATION);
    setAnnouncement(`Práctica enfocada en ${CATEGORY_LABELS[category]}.`);
    resetQuestion(category, difficulty, true);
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

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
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

    const elapsedMs = measureElapsedMs(questionStartedAtRef.current);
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
      const attemptVerdict = verdictMeta("answered", graded).key;
      setSprintAttempts((prev) => [
        ...prev,
        {
          questionId: question.id,
          prompt: question.prompt,
          category: question.category,
          categoryLabel: question.categoryLabel,
          unit: question.unit,
          userValue: graded.userValue,
          exactAnswer: question.exactAnswer,
          verdict: attemptVerdict,
          correct: graded.correct,
          revealed: false,
          shortcut: question.shortcut,
          formula: question.formula,
          elapsedMs,
        },
      ]);
    }

    setRecordOverride((prev) => {
      const base = prev ?? initialRecord;
      const next = updateMathDrillRecord(base, {
        attemptedDelta: 1,
        correctDelta: graded.correct ? 1 : 0,
        streak: nextSession.bestStreak,
        sprintScore: nextSprintCorrect,
        category: question.category,
        elapsedMs,
      });
      saveMathDrillRecord(next);
      return next;
    });
    recordStudyActivity();

    focusTargetRef.current = "next";
  }

  function handleReveal() {
    if (phase !== "idle") return;
    const elapsedMs = measureElapsedMs(questionStartedAtRef.current);
    setInputError(null);
    setResult(null);
    setPhase("revealed");
    setSessionStats((prev) => ({ ...prev, streak: 0 }));
    if (sprintMode && sprintState === "running") {
      setSprintStats((prev) => ({ ...prev, streak: 0 }));
      setSprintAttempts((prev) => [
        ...prev,
        {
          questionId: question.id,
          prompt: question.prompt,
          category: question.category,
          categoryLabel: question.categoryLabel,
          unit: question.unit,
          userValue: null,
          exactAnswer: question.exactAnswer,
          verdict: "revealed",
          correct: false,
          revealed: true,
          shortcut: question.shortcut,
          formula: question.formula,
          elapsedMs,
        },
      ]);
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

  const gradedSprintAttempts = sprintAttempts.filter((a) => !a.revealed);
  const sprintTotalMs = gradedSprintAttempts.reduce((sum, a) => sum + a.elapsedMs, 0);
  const sprintAvgPaceSec = computeAveragePaceSeconds(sprintTotalMs, gradedSprintAttempts.length);
  const sprintPaceLabel =
    sprintAvgPaceSec !== null ? `${formatPaceSeconds(sprintAvgPaceSec)}/preg.` : "Sin datos";

  const sortedSprintAttempts = useMemo(
    () => sortSprintAttemptsForReview(sprintAttempts),
    [sprintAttempts],
  );
  const missedSprintAttempts = useMemo(
    () => sortedSprintAttempts.filter((a) => !a.correct || a.revealed),
    [sortedSprintAttempts],
  );
  const hasBothReviewGroups =
    missedSprintAttempts.length > 0 && missedSprintAttempts.length < sortedSprintAttempts.length;
  const visibleReviewAttempts =
    reviewFilter === "missed" && hasBothReviewGroups ? missedSprintAttempts : sortedSprintAttempts;
  const weakestSprintCategory = useMemo(
    () => findWeakestSprintCategory(sprintAttempts),
    [sprintAttempts],
  );

  const categoryBreakdowns = useMemo(() => {
    if (!record.byCategory) return [];
    const items: {
      category: DrillCategory;
      label: string;
      attempted: number;
      accuracyPct: number;
      paceLabel: string | null;
    }[] = [];
    for (const cat of TRACKED_CATEGORIES) {
      const entry = record.byCategory[cat];
      if (!entry || entry.attempted <= 0) continue;
      const accuracyPct = Math.round((entry.correct / entry.attempted) * 100);
      const paceSec =
        entry.totalMs > 0 ? computeAveragePaceSeconds(entry.totalMs, entry.attempted) : null;
      items.push({
        category: cat,
        label: CATEGORY_LABELS[cat],
        attempted: entry.attempted,
        accuracyPct,
        paceLabel: paceSec !== null ? formatPaceSeconds(paceSec) : null,
      });
    }
    return items;
  }, [record.byCategory]);

  return (
    <div ref={cardRef} className={drill.card} data-testid="math-drill">
      {sprintMode ? (
        <div className={styles.sprintTrack} aria-hidden="true">
          <span
            className={styles.sprintFill}
            data-urgent={isUrgent ? "true" : undefined}
            style={{ width: `${sprintProgressPct}%` }}
          />
        </div>
      ) : null}

      <div className={drill.toolbar}>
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
            Contrarreloj 60 s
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
                ? `${record.bestStreak} racha / ${record.bestSprintScore} contrarreloj`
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

      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      {sprintMode && sprintState === "finished" ? (
        <DrillSummary
          testId="sprint-summary"
          shareTestId="math-share-card"
          tag="Contrarreloj completado"
          title="60 segundos terminados"
          text={sprintFeedbackCopy(sprintStats)}
          stats={[
            ["Aciertos", `${sprintStats.correct} / ${sprintStats.attempted}`],
            ["Precisión", `${accuracyPct ?? 0} %`],
            ["Mejor racha", sprintStats.bestStreak],
            ["Ritmo medio", sprintPaceLabel],
          ]}
          details={
            sprintAttempts.length > 0 ? (
              <section
                aria-label="Repaso de respuestas de la contrarreloj"
                className={styles.reviewSection}
                data-testid="sprint-review"
              >
                <div className={styles.reviewHead}>
                  <div className={styles.reviewTitleGroup}>
                    <h4 className={styles.reviewTitle}>Repaso de la ronda</h4>
                    <p className={styles.reviewHint}>
                      Fallos y trucos mostrados aparecen primero para fijar cada atajo mental.
                    </p>
                  </div>
                  {hasBothReviewGroups ? (
                    <div
                      className={styles.reviewFilter}
                      role="group"
                      aria-label="Filtrar repaso de la contrarreloj"
                    >
                      <button
                        type="button"
                        className={styles.filterBtn}
                        aria-pressed={reviewFilter === "all"}
                        onClick={() => setReviewFilter("all")}
                      >
                        Todas ({sprintAttempts.length})
                      </button>
                      <button
                        type="button"
                        className={styles.filterBtn}
                        aria-pressed={reviewFilter === "missed"}
                        onClick={() => setReviewFilter("missed")}
                      >
                        Fallos y trucos ({missedSprintAttempts.length})
                      </button>
                    </div>
                  ) : null}
                </div>

                <ol className={styles.reviewList}>
                  {visibleReviewAttempts.map((attempt, idx) => {
                    const badge = verdictTagMeta(attempt.verdict);
                    const isMissed = !attempt.correct || attempt.revealed;
                    return (
                      <li
                        key={`${attempt.questionId}-${idx}`}
                        className={styles.reviewItem}
                        data-verdict={attempt.verdict}
                        data-missed={isMissed ? "true" : undefined}
                        data-testid="sprint-review-item"
                      >
                        <div className={styles.reviewItemHead}>
                          <div className={styles.reviewTags}>
                            <Tag tone="accent" variant="mono">
                              {attempt.categoryLabel}
                            </Tag>
                            <Tag tone={badge.tone} variant="outline">
                              {badge.label}
                            </Tag>
                          </div>
                          <span className={styles.reviewTime}>
                            {formatPaceSeconds(attempt.elapsedMs / 1000)}
                          </span>
                        </div>

                        <p className={styles.reviewPrompt}>{attempt.prompt}</p>

                        <dl className={styles.reviewAnswers}>
                          <div className={styles.reviewAnswerPair}>
                            <dt>Tu respuesta</dt>
                            <dd>
                              {attempt.revealed || attempt.userValue === null
                                ? "Truco mostrado sin responder"
                                : formatWithUnit(attempt.userValue, attempt.unit)}
                            </dd>
                          </div>
                          <div className={styles.reviewAnswerPair}>
                            <dt>Resultado exacto</dt>
                            <dd>{formatWithUnit(attempt.exactAnswer, attempt.unit)}</dd>
                          </div>
                        </dl>

                        <div className={styles.shortcutBox}>
                          <p className={styles.shortcutTitle}>Truco de cálculo mental</p>
                          <p className={styles.shortcutText}>{attempt.shortcut}</p>
                          <p className={styles.formula}>Fórmula: {attempt.formula}</p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ) : null
          }
          shareText={shareText}
          onAnnounce={setAnnouncement}
        >
          {weakestSprintCategory ? (
            <Button
              variant="primary"
              data-testid="sprint-practice-weakest"
              onClick={() => handlePracticeWeakestCategory(weakestSprintCategory.category)}
            >
              Practicar {weakestSprintCategory.label}
            </Button>
          ) : null}
          <Button variant="secondary" data-sprint-restart="true" onClick={handleRestartSprint}>
            Repetir contrarreloj de 60 s
          </Button>
          <Button variant="ghost" onClick={handleExitSprint}>
            Volver al modo sin reloj
          </Button>
        </DrillSummary>
      ) : (
        <div className={drill.stage}>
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
              <div className={drill.actions}>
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

      {categoryBreakdowns.length > 0 ? (
        <ul
          className={styles.categoryStrip}
          aria-label="Precisión y ritmo por categoría"
          data-testid="math-category-strip"
        >
          {categoryBreakdowns.map((item) => (
            <li key={item.category} className={styles.categoryChip}>
              <span className={styles.categoryChipName}>{item.label}</span>
              <span className={styles.categoryChipStat}>
                {item.accuracyPct} %{item.paceLabel ? ` (${item.paceLabel})` : ""}
              </span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
