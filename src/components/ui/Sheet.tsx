"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./sheet.module.css";

export type SheetPlacement = "center" | "top" | "bottom" | "side";

/**
 * The one overlay surface behind `Dialog` and `Sheet`, built on the native <dialog> element: the
 * browser handles the focus trap, Esc, inert background and returning focus to the opener. We add
 * the backdrop-click close and the enter and exit motion (CSS only, off under reduced motion).
 *
 * From 600 px up it is a centred modal; under 600 px it is a bottom sheet padded for the home
 * indicator, unless `placement="top"` (the command palette, so the keyboard never covers it).
 * `placement="side"` is a full-height panel on the right from 600 px up (reference drawers such
 * as the sources list) and the same bottom sheet on phones.
 * The close button is always there: closing never depends on dragging.
 * `inlineWithoutScript` keeps the content readable in the page when scripting is off (the dialog
 * would otherwise stay closed and hidden): used where the content is part of the document.
 *
 * `title` is always the accessible name; `hideTitle` keeps it for screen readers only.
 * Use `Dialog` for decisions and short forms, `Sheet` for secondary choices (filters, details).
 * Not for the main task of a page.
 */
export function Sheet({
  open,
  onClose,
  title,
  hideTitle = false,
  placement = "bottom",
  inlineWithoutScript = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  hideTitle?: boolean;
  placement?: SheetPlacement;
  inlineWithoutScript?: boolean;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      data-placement={placement}
      data-noscript-inline={inlineWithoutScript || undefined}
      className={`${styles.dialog} ${placement === "top" ? styles.top : ""} ${
        placement === "side" ? styles.side : ""
      }`}
      onClose={onClose}
      // Clicks on the backdrop land on the <dialog> itself; the panel inside fills it.
      onClick={(e) => {
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className={styles.panel}>
        <div className={hideTitle ? styles.srOnly : styles.head}>
          <h2 id={titleId} className={styles.title}>
            {title}
          </h2>
          {hideTitle ? null : (
            <button
              type="button"
              className={styles.close}
              aria-label="Cerrar"
              onClick={() => ref.current?.close()}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
