"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { getQuickChecksForChapter, type QuickCheckItem } from "@/lib/guide/quick-checks";
import {
  getQuickCheckSnapshot,
  getServerQuickCheckSnapshot,
  subscribeQuickChecks,
  toggleQuickCheckStatus,
} from "@/lib/guide/study-store";
import styles from "./chapter-quick-check.module.css";

function QuickCheckCard({ item }: { item: QuickCheckItem }) {
  const answerId = useId();
  const [revealed, setRevealed] = useState(false);
  const status = useSyncExternalStore(
    subscribeQuickChecks,
    () => getQuickCheckSnapshot(item.id),
    getServerQuickCheckSnapshot,
  );

  return (
    <div className={styles.card}>
      <div className={styles.header}>
        <p className={styles.eyebrow}>Comprueba que lo tienes claro</p>
        {status === "mastered" ? (
          <span className={`${styles.pill} ${styles.pillMastered}`}>Dominado</span>
        ) : status === "review" ? (
          <span className={`${styles.pill} ${styles.pillReview}`}>Repasar luego</span>
        ) : null}
      </div>

      <p className={styles.prompt}>{item.prompt}</p>

      <div className={styles.revealRow}>
        <button
          type="button"
          className={styles.revealBtn}
          aria-expanded={revealed}
          aria-controls={answerId}
          onClick={() => setRevealed((prev) => !prev)}
        >
          {revealed ? "Ocultar respuesta clave" : "Ver respuesta clave"}
        </button>
      </div>

      <div id={answerId} hidden={!revealed} className={styles.answerBox}>
        <p className={styles.answer}>{item.answer}</p>

        <div className={styles.ratingRow}>
          <span className={styles.ratingLabel}>¿Lo recuerdas bien?</span>
          <div className={styles.ratingActions}>
            <button
              type="button"
              className={`${styles.rateBtn} ${styles.rateMastered}`}
              aria-pressed={status === "mastered"}
              onClick={() => toggleQuickCheckStatus(item.id, "mastered")}
            >
              Lo domino
            </button>
            <button
              type="button"
              className={`${styles.rateBtn} ${styles.rateReview}`}
              aria-pressed={status === "review"}
              onClick={() => toggleQuickCheckStatus(item.id, "review")}
            >
              Repasar luego
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Active-recall concept check band rendered inside `<article>` right before `<footer className={guide.articleFoot}>`.
 * Intentionally uses `<section>` + `<p>` (never `<h2>`) so chapter heading invariants and TOC anchors
 * remain exact.
 */
export function ChapterQuickCheck({
  industrySlug,
  chapterSlug,
}: {
  industrySlug: string;
  chapterSlug: string;
}) {
  const items = getQuickChecksForChapter(industrySlug, chapterSlug);
  if (items.length === 0) return null;

  return (
    <section aria-label="Comprueba que lo tienes claro" className={styles.band}>
      {items.map((item) => (
        <QuickCheckCard key={item.id} item={item} />
      ))}
    </section>
  );
}
