"use client";

import { useId } from "react";
import { DRAFT_NOTES_MAX } from "@/lib/practice/draft";
import type { ModeMeta } from "@/lib/practice/mode-meta";
import styles from "./practice.module.css";

/**
 * Collapsible in-session rubric and local scratchpad shown during live chat.
 * Displays the four evaluation criteria for the active mode and keeps quick notes
 * strictly local to the current browser tab.
 */
export function RubricDrawer({
  id,
  modeInfo,
  notes,
  onNotesChange,
}: {
  id: string;
  modeInfo: ModeMeta;
  notes: string;
  onNotesChange: (next: string) => void;
}) {
  const headingId = useId();
  const notesId = useId();
  const hintId = useId();

  return (
    <aside id={id} aria-labelledby={headingId} className={styles.rubricDrawer}>
      <div className={styles.rubricSection}>
        <h3 id={headingId} className={styles.rubricTitle}>
          Rúbrica: {modeInfo.title}
        </h3>
        <p className={styles.muted}>Criterios con los que se evaluará tu respuesta al terminar.</p>
        <ol className={styles.rubricList}>
          {modeInfo.rubric.map((criterion) => (
            <li key={criterion.id} className={styles.rubricItem}>
              {criterion.label}
            </li>
          ))}
        </ol>
      </div>

      <div className={styles.rubricNotesBox}>
        <label htmlFor={notesId} className={styles.rubricNotesLabel}>
          Notas rápidas
        </label>
        <textarea
          id={notesId}
          className={styles.rubricNotes}
          value={notes}
          maxLength={DRAFT_NOTES_MAX}
          rows={5}
          placeholder="Estructura, supuestos, cálculos rápidos…"
          aria-describedby={hintId}
          onChange={(e) => onNotesChange(e.target.value)}
        />
        <p id={hintId} className={styles.muted}>
          Solo se guardan temporalmente en esta pestaña y no se envían a la IA.
        </p>
      </div>
    </aside>
  );
}
