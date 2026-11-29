"use client";

import type { ReactNode } from "react";
import { Sheet, type SheetPlacement } from "./Sheet";

/**
 * Modal dialog. Same surface as `Sheet` (native <dialog>, focus trap, Esc, backdrop click, focus
 * return): centred from 600 px up and a bottom sheet under 600 px, with its own enter and exit
 * motion. `placement="top"` keeps it at the top edge on phones too (the command palette).
 *
 * `title` is always the accessible name; `hideTitle` keeps it for screen readers only
 * (the command palette has its own search field as the visible header).
 */
export function Dialog({
  open,
  onClose,
  title,
  hideTitle = false,
  placement = "center",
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
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={title} hideTitle={hideTitle} placement={placement}>
      {children}
    </Sheet>
  );
}
