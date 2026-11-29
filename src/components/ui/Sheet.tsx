"use client";

import type { ReactNode } from "react";
import { Dialog } from "./Dialog";

/**
 * Panel for secondary choices (filters, details). At 375 px it slides up from the bottom edge as
 * a sheet; from 40 rem up it is the regular centred `Dialog`. Focus trap, Escape, backdrop click
 * and focus return come from the native `<dialog>` that `Dialog` wraps.
 * Not for the main task of a page, and not for anything that must not be dismissed.
 */
export function Sheet({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onClose={onClose} title={title} placement="bottom">
      {children}
    </Dialog>
  );
}
