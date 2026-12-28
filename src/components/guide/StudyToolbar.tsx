"use client";

import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import {
  clearStudyNote,
  exportStudyNotesMarkdown,
  getServerStudyNoteSnapshot,
  getServerStudyPrefsSnapshot,
  getStudyNoteSnapshot,
  getStudyPrefsSnapshot,
  parseStudyNoteSnapshot,
  parseStudyPrefsSnapshot,
  readAllStudyNotes,
  saveStudyNote,
  setStudyFocusMode,
  subscribeStudyNotes,
  subscribeStudyPrefs,
  toggleBookmark,
  toggleStudyFocusMode,
  toggleStudyFontSize,
} from "@/lib/guide/study-store";
import styles from "./study-toolbar.module.css";

const PANEL_EVENT = "path:study-notes-panel-change";
const openPanels = new Set<string>();

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable || Boolean(target.closest("[contenteditable='true']"));
}

function panelIdFor(noteKey: string): string {
  return `notas-${noteKey.replace(/[^a-z0-9_-]/gi, "-")}`;
}

function subscribePanel(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onEvent = () => listener();
  window.addEventListener(PANEL_EVENT, onEvent);
  return () => window.removeEventListener(PANEL_EVENT, onEvent);
}

function getPanelSnapshot(noteKey: string): boolean {
  return openPanels.has(noteKey);
}

function getServerPanelSnapshot(): boolean {
  return false;
}

function setNotesPanelOpen(noteKey: string, open: boolean): void {
  const changed = open ? !openPanels.has(noteKey) : openPanels.has(noteKey);
  if (!changed) return;
  if (open) openPanels.add(noteKey);
  else openPanels.delete(noteKey);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(PANEL_EVENT, { detail: { noteKey, open } }));
  }
}

function toggleNotesPanel(noteKey: string): void {
  setNotesPanelOpen(noteKey, !openPanels.has(noteKey));
}

export type StudyToolbarProps = {
  noteKey: string;
  title: string;
  href: string;
};

/**
 * Compact chapter-header reading controls:
 * - `A` / `A+` reading text size toggle (`path:study-prefs.v1`)
 * - `Foco` distraction-free reading mode toggle (`Escape` exits)
 * - `Guardar` / `Guardado` toggle opening the sibling `ChapterNotesPanel`
 */
export function StudyToolbar({ noteKey }: StudyToolbarProps) {
  const prefsSnapshot = useSyncExternalStore(
    subscribeStudyPrefs,
    getStudyPrefsSnapshot,
    getServerStudyPrefsSnapshot,
  );
  const noteSnapshot = useSyncExternalStore(
    subscribeStudyNotes,
    () => getStudyNoteSnapshot(noteKey),
    getServerStudyNoteSnapshot,
  );
  const panelOpen = useSyncExternalStore(
    subscribePanel,
    () => getPanelSnapshot(noteKey),
    getServerPanelSnapshot,
  );

  const prefs = parseStudyPrefsSnapshot(prefsSnapshot);
  const entry = parseStudyNoteSnapshot(noteSnapshot);
  const isLarge = prefs.fontSize === "large";
  const isBookmarked = entry?.bookmarked === true;
  const hasNote = (entry?.note.trim().length ?? 0) > 0;
  const panelId = panelIdFor(noteKey);

  // Escape exits focus mode cleanly when no modal dialog is open and focus is not in an input.
  useEffect(() => {
    if (!prefs.focusMode) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (isEditableElement(event.target)) return;
      if (document.querySelector("dialog[open]")) return;
      setStudyFocusMode(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [prefs.focusMode]);

  return (
    <div className={styles.toolbar} role="group" aria-label="Herramientas de lectura">
      <button
        type="button"
        className={styles.control}
        aria-pressed={isLarge}
        title={isLarge ? "Volver al tamaño de texto normal" : "Aumentar tamaño de texto"}
        onClick={() => toggleStudyFontSize()}
      >
        <span className={styles.controlInner}>
          <span className={styles.sizeMark}>{isLarge ? "A+" : "A"}</span>
          <span className={styles.srOnly}> tamaño de texto</span>
        </span>
      </button>

      <button
        type="button"
        className={styles.control}
        aria-pressed={prefs.focusMode}
        title={prefs.focusMode ? "Salir del modo foco (Esc)" : "Activar modo foco"}
        onClick={() => toggleStudyFocusMode()}
      >
        <span className={styles.controlInner}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
            <path
              d="M4 9V5h4M16 5h4v4M20 15v4h-4M8 19H4v-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Foco</span>
        </span>
      </button>

      <button
        type="button"
        className={styles.control}
        aria-expanded={panelOpen}
        aria-controls={panelId}
        data-active={isBookmarked || hasNote ? "true" : undefined}
        title={isBookmarked ? "Capítulo guardado y notas" : "Guardar capítulo y tomar notas"}
        onClick={() => toggleNotesPanel(noteKey)}
      >
        <span className={styles.controlInner}>
          <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
            <path
              d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"
              fill={isBookmarked ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{isBookmarked ? "Guardado" : "Guardar"}</span>
          {!isBookmarked && hasNote ? <span className={styles.noteDot} aria-hidden="true" /> : null}
        </span>
      </button>
    </div>
  );
}

/**
 * Collapsible inline bookmark & personal notes drawer rendered directly beneath the chapter hero.
 * Persists strictly in `localStorage` (`path:study-notes.v1`) and supports local Markdown export.
 */
export function ChapterNotesPanel({ noteKey, title, href }: StudyToolbarProps) {
  const textareaId = useId();
  const panelId = panelIdFor(noteKey);

  const noteSnapshot = useSyncExternalStore(
    subscribeStudyNotes,
    () => getStudyNoteSnapshot(noteKey),
    getServerStudyNoteSnapshot,
  );
  const panelOpen = useSyncExternalStore(
    subscribePanel,
    () => getPanelSnapshot(noteKey),
    getServerPanelSnapshot,
  );

  const entry = parseStudyNoteSnapshot(noteSnapshot);
  const storedNote = entry?.note ?? "";
  const isBookmarked = entry?.bookmarked === true;

  // Null means follow `storedNote`; non-null holds the live value while typing before debounce flushes.
  const [draft, setDraft] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestDraftRef = useRef<string | null>(null);

  const value = draft ?? storedNote;

  const flushNote = useCallback(
    (nextText: string) => {
      if (timerRef.current) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
      latestDraftRef.current = null;
      saveStudyNote(noteKey, nextText, { title, href });
      setSavedNotice(true);
    },
    [href, noteKey, title],
  );

  // Flush any pending unsaved keystroke when unmounting.
  useEffect(() => {
    return () => {
      if (timerRef.current && latestDraftRef.current !== null) {
        clearTimeout(timerRef.current);
        saveStudyNote(noteKey, latestDraftRef.current, { title, href });
      }
    };
  }, [href, noteKey, title]);

  const handleNoteChange = (nextText: string) => {
    setDraft(nextText);
    latestDraftRef.current = nextText;
    setSavedNotice(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      flushNote(nextText);
    }, 250);
  };

  const handleBlur = () => {
    if (latestDraftRef.current !== null) {
      flushNote(latestDraftRef.current);
    }
    setDraft(null);
  };

  const handleToggleBookmark = () => {
    if (latestDraftRef.current !== null) {
      flushNote(latestDraftRef.current);
      setDraft(null);
    }
    toggleBookmark(noteKey, { title, href });
    setSavedNotice(true);
  };

  const handleClearNote = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    latestDraftRef.current = null;
    setDraft(null);
    clearStudyNote(noteKey);
    setSavedNotice(true);
  };

  const handleExportMarkdown = () => {
    if (latestDraftRef.current !== null) {
      flushNote(latestDraftRef.current);
      setDraft(null);
    }
    const markdown = exportStudyNotesMarkdown(readAllStudyNotes());
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "path-notas.md";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const showSavedStatus = savedNotice || isBookmarked || value.trim().length > 0;

  return (
    <section
      id={panelId}
      aria-label="Notas y marcador del capítulo"
      hidden={!panelOpen}
      className={styles.panel}
    >
      <div className={styles.panelHeader}>
        <button
          type="button"
          className={styles.bookmarkBtn}
          aria-pressed={isBookmarked}
          onClick={handleToggleBookmark}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
            <path
              d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1z"
              fill={isBookmarked ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{isBookmarked ? "Capítulo guardado" : "Guardar capítulo"}</span>
        </button>

        <button
          type="button"
          className={styles.closeBtn}
          aria-label="Cerrar panel de notas"
          onClick={() => setNotesPanelOpen(noteKey, false)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className={styles.icon}>
            <path
              d="M6 6l12 12M18 6L6 18"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
      </div>

      <div className={styles.field}>
        <label htmlFor={textareaId} className={styles.fieldLabel}>
          Tus notas sobre este capítulo
        </label>
        <textarea
          id={textareaId}
          className={styles.textarea}
          rows={4}
          value={value}
          onChange={(e) => handleNoteChange(e.target.value)}
          onBlur={handleBlur}
          placeholder="Anota ideas clave, dudas o cifras que quieras repasar más adelante..."
        />
      </div>

      <div className={styles.panelFooter}>
        <p className={styles.status} role="status" aria-live="polite">
          {showSavedStatus
            ? "Guardado en este navegador"
            : "Tus notas se guardan solo en este navegador"}
        </p>

        <div className={styles.panelActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            disabled={value.length === 0}
            onClick={handleClearNote}
          >
            Borrar nota
          </button>
          <button type="button" className={styles.secondaryBtn} onClick={handleExportMarkdown}>
            Descargar notas (.md)
          </button>
        </div>
      </div>
    </section>
  );
}
