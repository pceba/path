"use client";

import type { ReactNode } from "react";
import { Sheet, type SheetPlacement } from "./Sheet";
import styles from "./sheet.module.css";

/**
 * Modal dialog. Same surface as `Sheet` (native <dialog>, focus trap, Esc, backdrop click, focus
 * return): centred from 600 px up and a bottom sheet under 600 px, with its own enter and exit
 * motion. `placement="top"` keeps it at the top edge on phones too (the command palette).
 *
 * `title` is always the accessible name; `hideTitle` keeps it for screen readers only
 * (the command palette has its own search field as the visible header) and leaves the padding to
 * the content. With a visible title the body gets the same side margin as the title. `wide` is for
 * tables and comparisons.
 */
export function Dialog({
  open,
  onClose,
  title,
  hideTitle = false,
  placement = "center",
  wide = false,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  hideTitle?: boolean;
  /**
   * `top` sits near the top edge (palette); `center` is the default; `bottom` is the same as
   * `center` and kept for existing callers.
   */
  placement?: SheetPlacement;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      hideTitle={hideTitle}
      placement={placement}
      wide={wide}
    >
      {hideTitle ? children : <div className={styles.content}>{children}</div>}
    </Sheet>
  );
}
