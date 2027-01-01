"use client";

import {
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import { announce } from "@/components/ui/LiveRegion";
import { Tag } from "@/components/ui/Tag";
import { useReturnFocus } from "@/lib/a11y/focus";
import {
  formatRehearsalScore,
  getQuestionPracticeServerSnapshot,
  getQuestionPracticeSnapshot,
  isQuestionBookmarked,
  isQuestionPracticed,
  MAX_OUTLINE_LENGTH,
  saveQuestionOutline,
  saveQuestionPractice,
  subscribeQuestionPractice,
  toggleQuestionBookmark,
} from "@/lib/question-bank/rehearsal-store";
import { QuestionListUnbookmarkContext } from "./QuestionListFocusContext";
import styles from "./question-rehearsal.module.css";

type TimerPreset = {
  seconds: number;
  label: string;
  announcement: string;
};

const DEFAULT_PRESET: TimerPreset = {
  seconds: 120,
  label: "2 min",
  announcement: "2 minutos",
};

const TIMER_PRESETS: readonly TimerPreset[] = [
  { seconds: 30, label: "30 s", announcement: "30 segundos" },
  DEFAULT_PRESET,
  { seconds: 180, label: "3 min", announcement: "3 minutos" },
];
const SCORE_STEPS = [1, 2, 3, 4, 5] as const;

type RehearsalCriterion = { id: string; label: string };

function formatTimer(seconds: number): string {
  const clamped = Math.max(0, seconds);
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

/**
 * Zero-AI solo rehearsal island mounted inside each QuestionBlock.
 * `children` sits next to the button (the link to the AI practice).
 * Uses <div>/<fieldset> (never <ul>) to preserve the 4-item rubric list structure in QuestionBlock.
 */
export function QuestionRehearsal({
  questionId,
  topic,
  rubric,
  children,
}: {
  questionId: string;
  topic: string;
  rubric: readonly RehearsalCriterion[];
  children?: ReactNode;
}) {
  const panelId = useId();
  const notesId = useId();
  const onBeforeUnbookmark = useContext(QuestionListUnbookmarkContext);

  const practiceMap = useSyncExternalStore(
    subscribeQuestionPractice,
    getQuestionPracticeSnapshot,
    getQuestionPracticeServerSnapshot,
  );
  const saved = practiceMap[questionId];
  const practiced = isQuestionPracticed(saved) ? saved : undefined;
  const bookmarked = isQuestionBookmarked(saved);

  const [open, setOpen] = useState(false);
  const toggleBtnRef = useRef<HTMLButtonElement>(null);
  const [preset, setPreset] = useState<TimerPreset>(DEFAULT_PRESET);
  const [secondsLeft, setSecondsLeft] = useState(DEFAULT_PRESET.seconds);
  const [running, setRunning] = useState(false);
  const [notesDraft, setNotesDraft] = useState<string | null>(null);
  const [scores, setScores] = useState<Record<string, number>>({});
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const expiredAnnounced = useRef(false);

  const notes = notesDraft ?? saved?.outline ?? "";

  useReturnFocus(open, toggleBtnRef);

  useEffect(() => {
    if (!open || !running || secondsLeft <= 0) return;
    const id = window.setTimeout(() => {
      if (secondsLeft <= 1) {
        setSecondsLeft(0);
        setRunning(false);
        if (!expiredAnnounced.current) {
          expiredAnnounced.current = true;
          announce(`Tiempo terminado. Han pasado ${preset.announcement}.`, "polite");
        }
      } else {
        setSecondsLeft((prev) => Math.max(0, prev - 1));
      }
    }, 1000);
    return () => window.clearTimeout(id);
  }, [open, running, secondsLeft, preset.announcement]);

  function handleToggleOpen() {
    setOpen((prev) => {
      const next = !prev;
      if (next && practiced && Object.keys(scores).length === 0) {
        setScores(practiced.scores);
      }
      if (!next) {
        if (notesDraft !== null) {
          saveQuestionOutline(questionId, notesDraft);
          setNotesDraft(null);
        }
        setRunning(false);
        setSavedMessage(null);
      }
      return next;
    });
  }

  function handleToggleBookmark() {
    if (bookmarked) {
      onBeforeUnbookmark?.(questionId);
    }
    const nextBookmarked = toggleQuestionBookmark(questionId);
    announce(nextBookmarked ? "Pregunta guardada." : "Pregunta quitada de guardadas.", "polite");
  }

  function handleSelectPreset(nextPreset: TimerPreset) {
    setPreset(nextPreset);
    setRunning(false);
    setSecondsLeft(nextPreset.seconds);
    expiredAnnounced.current = false;
  }

  function handleResetTimer() {
    setRunning(false);
    setSecondsLeft(preset.seconds);
    expiredAnnounced.current = false;
  }

  function handleScore(criterionId: string, value: number) {
    setSavedMessage(null);
    setScores((prev) => ({ ...prev, [criterionId]: value }));
  }

  function handleNotesBlur() {
    if (notesDraft === null) return;
    saveQuestionOutline(questionId, notesDraft);
    setNotesDraft(null);
  }

  function handleSaveOutline() {
    const savedOutline = saveQuestionOutline(questionId, notes);
    setNotesDraft(null);
    const message = savedOutline
      ? "Esquema guardado en este navegador."
      : "Esquema borrado de este navegador.";
    setSavedMessage(message);
    announce(message, "polite");
  }

  function handleSave() {
    const result = saveQuestionPractice(questionId, scores, new Date(), notes);
    if (!result) return;
    setNotesDraft(null);
    setRunning(false);
    const message = "Autoevaluación guardada.";
    setSavedMessage(message);
    announce(message, "polite");
  }

  const ratedValues = rubric
    .map((c) => scores[c.id])
    .filter((v): v is number => typeof v === "number" && v >= 1 && v <= 5);
  const canSave = ratedValues.length > 0;
  const draftAvg = canSave ? ratedValues.reduce((sum, n) => sum + n, 0) / ratedValues.length : null;

  const trimmedTopic = topic.trim();
  const topicContext = trimmedTopic ? ` esta pregunta: ${trimmedTopic}` : " esta pregunta";

  return (
    <div className={styles.root}>
      <div className={styles.triggerRow}>
        <button
          ref={toggleBtnRef}
          type="button"
          className={styles.toggleBtn}
          aria-expanded={open}
          aria-controls={panelId}
          data-testid={`rehearsal-toggle-${questionId}`}
          onClick={handleToggleOpen}
        >
          {open ? "Cerrar ensayo" : `Ensayar sin IA (${preset.label})`}
          <span className="sr-only">{topicContext}</span>
        </button>

        <button
          type="button"
          className={styles.bookmarkBtn}
          aria-pressed={bookmarked}
          data-bookmarked={bookmarked ? "true" : undefined}
          data-testid={`bookmark-toggle-${questionId}`}
          onClick={handleToggleBookmark}
        >
          <Icon name={bookmarked ? "bookmark-filled" : "bookmark"} size={16} />
          Guardar
          <span className="sr-only">{topicContext}</span>
        </button>

        {practiced ? (
          <span data-testid={`rehearsal-pill-${questionId}`}>
            <Tag tone="accent" variant="outline">
              Ensayada: {formatRehearsalScore(practiced.avgScore)}/5
            </Tag>
          </span>
        ) : null}
        {children}
      </div>

      {open ? (
        <div id={panelId} className={styles.panel} data-testid={`rehearsal-panel-${questionId}`}>
          <div className={styles.timerBar}>
            <div className={styles.timerReadout}>
              <span className={styles.timerLabel}>Cronómetro</span>
              <span
                role="timer"
                aria-label="Tiempo restante de ensayo"
                className={styles.timerClock}
                data-urgent={secondsLeft <= 15 && secondsLeft > 0 ? "true" : undefined}
              >
                {formatTimer(secondsLeft)}
              </span>
            </div>
            <div className={styles.presetGroup} role="group" aria-label="Duración del cronómetro">
              {TIMER_PRESETS.map((option) => (
                <button
                  key={option.seconds}
                  type="button"
                  className={styles.presetBtn}
                  aria-pressed={preset.seconds === option.seconds}
                  onClick={() => handleSelectPreset(option)}
                >
                  {option.label}
                </button>
              ))}
            </div>
            <div className={styles.timerActions}>
              <Button
                type="button"
                variant="secondary"
                onClick={() => {
                  if (secondsLeft === 0) {
                    setSecondsLeft(preset.seconds);
                    expiredAnnounced.current = false;
                  }
                  setRunning((prev) => !prev);
                }}
              >
                {running ? "Pausar" : secondsLeft === 0 ? "Reiniciar y empezar" : "Iniciar"}
              </Button>
              <Button type="button" variant="ghost" onClick={handleResetTimer}>
                Reiniciar
              </Button>
            </div>
          </div>

          <div className={styles.notesBlock}>
            <label htmlFor={notesId} className={styles.notesLabel}>
              Tu esquema rápido
            </label>
            <textarea
              id={notesId}
              className={styles.textarea}
              rows={3}
              maxLength={MAX_OUTLINE_LENGTH}
              placeholder="Apunta tu estructura en 3 puntos, cifras clave o la conclusión con la que abrirías..."
              value={notes}
              onChange={(e) => {
                setSavedMessage(null);
                setNotesDraft(e.target.value);
              }}
              onBlur={handleNotesBlur}
            />
          </div>

          <div className={styles.rubricBlock}>
            <div className={styles.rubricHead}>
              <p className={styles.rubricLabel}>Autoevaluación (1 a 5 por criterio)</p>
              {draftAvg !== null ? (
                <span className={styles.draftAvg}>Media: {formatRehearsalScore(draftAvg)}/5</span>
              ) : null}
            </div>

            <div className={styles.criteriaGrid}>
              {rubric.map((criterion) => {
                const current = scores[criterion.id] ?? 0;
                return (
                  <fieldset key={criterion.id} className={styles.criterionRow}>
                    <legend className={styles.criterionName}>{criterion.label}</legend>
                    <div className={styles.scoreButtons}>
                      {SCORE_STEPS.map((n) => {
                        const active = current === n;
                        return (
                          <button
                            key={n}
                            type="button"
                            className={styles.scoreBtn}
                            aria-pressed={active}
                            aria-label={`${criterion.label}: ${n} de 5`}
                            onClick={() => handleScore(criterion.id, n)}
                          >
                            {n}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}
            </div>
          </div>

          <div className={styles.footer}>
            <Button type="button" variant="primary" disabled={!canSave} onClick={handleSave}>
              Guardar autoevaluación
            </Button>
            <Button type="button" variant="secondary" onClick={handleSaveOutline}>
              Guardar esquema
            </Button>
            <Button type="button" variant="ghost" onClick={handleToggleOpen}>
              Cerrar ensayo
            </Button>
          </div>

          {savedMessage ? <p className={styles.savedNote}>{savedMessage}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
