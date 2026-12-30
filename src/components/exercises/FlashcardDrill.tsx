"use client";

import {
  useCallback,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { Button, Tag } from "@/components/ui";
import { useFocusOnTransition } from "@/lib/a11y/focus";
import {
  countMastered,
  FLASHCARD_INDUSTRIES,
  FLASHCARDS,
  getFlashcardsServerSnapshot,
  getFlashcardsSnapshot,
  nextCardQueue,
  rateCard,
  resetFlashcards,
  subscribeFlashcards,
  type FlashcardFilter,
  type FlashcardRating,
} from "@/lib/exercises/flashcards";
import drill from "./drill.module.css";
import styles from "./flashcard-drill.module.css";

let initialNowSubscribers = 0;
let cachedInitialNowMs = 0;

function subscribeInitialNowMs(): () => void {
  initialNowSubscribers += 1;
  return () => {
    initialNowSubscribers = Math.max(0, initialNowSubscribers - 1);
    if (initialNowSubscribers === 0) {
      cachedInitialNowMs = 0;
    }
  };
}

function getInitialNowMsSnapshot(): number {
  if (cachedInitialNowMs === 0) {
    cachedInitialNowMs = Date.now();
  }
  return cachedInitialNowMs;
}

const getInitialNowMsServerSnapshot = () => 0;

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) {
    return true;
  }
  return false;
}

/**
 * Interactive spaced-repetition (Leitner) flashcards gym across all 7 industries.
 * Zero AI, zero network calls, 100% browser-local persistence with safe SSR snapshots.
 */
export function FlashcardDrill() {
  const answerId = useId();
  const filterRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const cardBtnRef = useRef<HTMLButtonElement>(null);
  const completeHeadingRef = useRef<HTMLHeadingElement>(null);
  const interactedRef = useRef(false);

  const progress = useSyncExternalStore(
    subscribeFlashcards,
    getFlashcardsSnapshot,
    getFlashcardsServerSnapshot,
  );

  const [industry, setIndustry] = useState<FlashcardFilter>("todos");
  const [dueOnly, setDueOnly] = useState(true);
  const [flipped, setFlipped] = useState(false);
  const [sessionReviewed, setSessionReviewed] = useState(0);
  const [sessionCursor, setSessionCursor] = useState(0);
  const initialNowMs = useSyncExternalStore(
    subscribeInitialNowMs,
    getInitialNowMsSnapshot,
    getInitialNowMsServerSnapshot,
  );
  const [nowMsOverride, setNowMsOverride] = useState<number | null>(null);
  const nowMs = nowMsOverride ?? initialNowMs;
  const [announcement, setAnnouncement] = useState("");

  const queue = nextCardQueue(FLASHCARDS, progress, { industry, dueOnly }, nowMs);
  const activeCard = dueOnly ? queue[0] : queue[sessionCursor % Math.max(1, queue.length)];
  const masteredCount = countMastered(progress);
  const masteryPct = Math.round((masteredCount / FLASHCARDS.length) * 100);
  const activeIndustryLabel =
    FLASHCARD_INDUSTRIES.find((item) => item.id === industry)?.label ?? "Todos";
  const isComplete = !activeCard;

  useFocusOnTransition(isComplete, isComplete ? completeHeadingRef : cardBtnRef, {
    shouldFocus: () => interactedRef.current,
  });

  const handleRate = useCallback(
    (rating: FlashcardRating) => {
      if (!activeCard) return;
      interactedRef.current = true;
      const ts = Date.now();
      setNowMsOverride(ts);
      rateCard(activeCard.id, rating, ts);
      setFlipped(false);
      setSessionReviewed((n) => n + 1);
      if (!dueOnly) {
        setSessionCursor((n) => n + 1);
      }
      const label = rating === "again" ? "Repetir" : rating === "hard" ? "Dudé" : "Lo domino";
      setAnnouncement(`Tarjeta marcada como «${label}».`);
      cardBtnRef.current?.focus();
    },
    [activeCard, dueOnly],
  );

  // Keyboard shortcuts: 1/2/3 when flipped and focus is inside the drill (not in a text input).
  function handleDrillKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    if (!flipped || !activeCard) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (isInteractiveTarget(e.target)) return;
    if (e.key === "1") {
      e.preventDefault();
      handleRate("again");
    } else if (e.key === "2") {
      e.preventDefault();
      handleRate("hard");
    } else if (e.key === "3") {
      e.preventDefault();
      handleRate("good");
    }
  }

  function handleRevealAnswer() {
    setFlipped(true);
    cardBtnRef.current?.focus();
  }

  function handleIndustryChange(next: FlashcardFilter) {
    interactedRef.current = true;
    setIndustry(next);
    setFlipped(false);
    setSessionCursor(0);
    const label = FLASHCARD_INDUSTRIES.find((item) => item.id === next)?.label ?? "Todos";
    setAnnouncement(`Filtro cambiado a ${label}.`);
  }

  function handleFilterKeyDown(e: ReactKeyboardEvent<HTMLButtonElement>, idx: number) {
    const last = FLASHCARD_INDUSTRIES.length - 1;
    let nextIdx = -1;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      nextIdx = idx === last ? 0 : idx + 1;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      nextIdx = idx === 0 ? last : idx - 1;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = last;
    }
    if (nextIdx < 0) return;
    e.preventDefault();
    const target = FLASHCARD_INDUSTRIES[nextIdx];
    if (!target) return;
    handleIndustryChange(target.id);
    filterRefs.current[nextIdx]?.focus();
  }

  function handleToggleDueOnly() {
    interactedRef.current = true;
    setDueOnly((prev) => {
      const next = !prev;
      setFlipped(false);
      setSessionCursor(0);
      setAnnouncement(
        next ? "Mostrando solo tarjetas pendientes." : "Mostrando todas las tarjetas del filtro.",
      );
      return next;
    });
  }

  function handleResetProgress() {
    interactedRef.current = true;
    resetFlashcards();
    setFlipped(false);
    setSessionReviewed(0);
    setSessionCursor(0);
    setDueOnly(true);
    setNowMsOverride(Date.now());
    setAnnouncement("Progreso de tarjetas reiniciado.");
  }

  function handleReviewAll() {
    interactedRef.current = true;
    setDueOnly(false);
    setFlipped(false);
    setSessionCursor(0);
    setAnnouncement("Repasando todas las tarjetas del filtro.");
  }

  const cardProgress = activeCard ? progress[activeCard.id] : undefined;

  return (
    <div className={drill.card} data-testid="flashcard-drill" onKeyDown={handleDrillKeyDown}>
      <div className={styles.progressTrack} aria-hidden="true">
        <span className={styles.progressFill} style={{ width: `${masteryPct}%` }} />
      </div>

      <div className={drill.toolbar}>
        <div role="radiogroup" aria-label="Industria de las tarjetas" className={styles.filters}>
          {FLASHCARD_INDUSTRIES.map((item, idx) => {
            const active = industry === item.id;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  filterRefs.current[idx] = el;
                }}
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                className={styles.filterBtn}
                onClick={() => handleIndustryChange(item.id)}
                onKeyDown={(e) => handleFilterKeyDown(e, idx)}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className={styles.dueToggle}
          aria-pressed={dueOnly}
          onClick={handleToggleDueOnly}
        >
          <span className={styles.dueDot} aria-hidden="true" />
          Solo pendientes
        </button>
      </div>

      <div className={styles.statusBar}>
        <div className={styles.statusGroup}>
          <span className={styles.masteryBadge} data-testid="flashcards-mastered">
            {masteredCount} / {FLASHCARDS.length} dominadas
          </span>
          <span className={styles.queueStat} data-testid="flashcards-queue">
            {dueOnly
              ? `${queue.length} pendientes en ${activeIndustryLabel}`
              : `${queue.length} tarjetas en ${activeIndustryLabel}`}
          </span>
        </div>
        <span className={styles.sessionStat}>Repasadas hoy: {sessionReviewed}</span>
      </div>

      <div className="sr-only" role="status" aria-live="polite">
        {announcement}
      </div>

      {!activeCard ? (
        <div className={styles.complete} data-testid="flashcards-complete">
          <Tag tone="success" variant="mono">
            Sesión al día
          </Tag>
          <h3 ref={completeHeadingRef} tabIndex={-1} className={styles.completeTitle}>
            No quedan tarjetas pendientes en {activeIndustryLabel}
          </h3>
          <p className={styles.completeText}>
            Has repasado {sessionReviewed} tarjetas en esta sesión y dominas {masteredCount} de{" "}
            {FLASHCARDS.length} conceptos en este navegador. Las tarjetas volverán automáticamente
            cuando toque repasarlas.
          </p>
          <div className={drill.actions}>
            <Button type="button" variant="primary" onClick={handleReviewAll}>
              Repasar todas las tarjetas
            </Button>
            {industry !== "todos" ? (
              <Button
                type="button"
                variant="secondary"
                onClick={() => handleIndustryChange("todos")}
              >
                Ver las 7 industrias
              </Button>
            ) : null}
            <Button type="button" variant="ghost" onClick={handleResetProgress}>
              Reiniciar progreso
            </Button>
          </div>
        </div>
      ) : (
        <div className={drill.stage}>
          <div className={styles.cardMeta}>
            <div className={styles.tags}>
              <Tag tone="accent" variant="mono">
                {activeCard.industryLabel}
              </Tag>
              <Tag tone="neutral" variant="outline">
                {activeCard.topic}
              </Tag>
            </div>
            <span className={styles.boxLabel}>
              {cardProgress ? `Caja ${cardProgress.box} de 5` : "Nueva"}
            </span>
          </div>

          <div className={styles.flashcard} data-flipped={flipped ? "true" : undefined}>
            <button
              ref={cardBtnRef}
              type="button"
              className={styles.flashcardToggle}
              aria-expanded={flipped}
              aria-controls={answerId}
              data-testid="flashcard-surface"
              onClick={() => setFlipped((prev) => !prev)}
            >
              <span className={styles.faceEyebrow}>Pregunta de entrevista</span>
              <span className={styles.questionText} data-testid="flashcard-question">
                {activeCard.question}
              </span>
              {flipped ? (
                <span className={styles.revealPrompt}>Pulsa para ocultar la respuesta</span>
              ) : (
                <span className={styles.revealPrompt}>
                  Pulsa la tarjeta, <kbd className={styles.kbd}>Espacio</kbd> o{" "}
                  <kbd className={styles.kbd}>Intro</kbd> para ver la respuesta
                </span>
              )}
            </button>

            <div
              id={answerId}
              className={styles.answerBlock}
              hidden={!flipped}
              data-testid="flashcard-answer"
            >
              <p className={styles.answerLabel}>Idea clave</p>
              <p className={styles.answerText}>{activeCard.answer}</p>
              <div className={styles.tipBox}>
                <p className={styles.tipLabel}>Consejo en entrevista</p>
                <p className={styles.tipText}>{activeCard.tip}</p>
              </div>
            </div>
          </div>

          {flipped ? (
            <div className={styles.rateSection}>
              <p className={styles.rateHint}>
                ¿Cómo te ha salido? Valora para programar el repaso:
              </p>
              <div
                className={styles.rateRow}
                role="group"
                aria-label="Valorar dominio de la tarjeta"
              >
                <button
                  type="button"
                  className={styles.rateBtn}
                  data-tone="again"
                  onClick={() => handleRate("again")}
                >
                  <span className={styles.rateTitle}>Repetir</span>
                  <span className={styles.rateSub}>Vuelve ahora</span>
                  <kbd className={styles.kbd}>1</kbd>
                </button>
                <button
                  type="button"
                  className={styles.rateBtn}
                  data-tone="hard"
                  onClick={() => handleRate("hard")}
                >
                  <span className={styles.rateTitle}>Dudé</span>
                  <span className={styles.rateSub}>Repaso pronto</span>
                  <kbd className={styles.kbd}>2</kbd>
                </button>
                <button
                  type="button"
                  className={styles.rateBtn}
                  data-tone="good"
                  onClick={() => handleRate("good")}
                >
                  <span className={styles.rateTitle}>Lo domino</span>
                  <span className={styles.rateSub}>Sube de caja</span>
                  <kbd className={styles.kbd}>3</kbd>
                </button>
              </div>
            </div>
          ) : (
            <div className={drill.actions}>
              <Button type="button" variant="primary" onClick={handleRevealAnswer}>
                Ver respuesta
              </Button>
              {masteredCount > 0 ? (
                <Button type="button" variant="ghost" onClick={handleResetProgress}>
                  Reiniciar progreso
                </Button>
              ) : null}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
