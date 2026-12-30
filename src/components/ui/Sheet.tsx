"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Icon } from "@/components/icons";
import styles from "./sheet.module.css";

export type SheetPlacement = "center" | "top" | "bottom" | "side" | "fullscreen";

/**
 * The one overlay surface behind `Dialog` and `Sheet`, built on the native <dialog> element: the
 * browser handles the focus trap, Esc, inert background and returning focus to the opener. We add
 * the backdrop-click close and the enter and exit motion (CSS only, off under reduced motion).
 *
 * From 600 px up it is a centred modal; under 600 px it is a bottom sheet padded for the home
 * indicator, unless `placement="top"` (the command palette, so the keyboard never covers it) or
 * `placement="fullscreen"` (the mobile navigation menu, 100% by 100dvh).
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
  id,
  open,
  onClose,
  title,
  hideTitle = false,
  placement = "bottom",
  inlineWithoutScript = false,
  wide = false,
  children,
}: {
  id?: string;
  open: boolean;
  onClose: () => void;
  title: string;
  hideTitle?: boolean;
  placement?: SheetPlacement;
  inlineWithoutScript?: boolean;
  /** 60 rem instead of 32: for tables and comparisons. */
  wide?: boolean;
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

  const className = [
    styles.dialog,
    placement === "top" ? styles.top : "",
    placement === "side" ? styles.side : "",
    placement === "fullscreen" ? styles.fullscreen : "",
    placement !== "side" && placement !== "fullscreen" && wide ? styles.wide : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <dialog
      id={id}
      ref={ref}
      aria-labelledby={titleId}
      data-placement={placement}
      data-noscript-inline={inlineWithoutScript || undefined}
      className={className}
      onClose={onClose}
      // Clicks on the backdrop land on the <dialog> itself; the panel inside fills it.
      onClick={(e) => {
        if (placement !== "fullscreen" && e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <div className={styles.panel}>
        <div className={hideTitle ? "sr-only" : styles.head}>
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
              <Icon name="close" size={20} />
            </button>
          )}
        </div>
        {children}
      </div>
    </dialog>
  );
}
