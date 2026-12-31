"use client";

import { useEffect, type Ref } from "react";
import { Icon } from "@/components/icons";
import { Button } from "@/components/ui/Button";
import styles from "./tracker.module.css";

/** Polite live region with an undo button. The shared Toast has no action, so this one lives here. */
export function UndoBar({
  message,
  onUndo,
  onDismiss,
  undoRef,
}: {
  message: string | null;
  onUndo: () => void;
  onDismiss: () => void;
  undoRef?: Ref<HTMLButtonElement>;
}) {
  useEffect(() => {
    if (!message) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (document.querySelector("dialog[open]")) return;
      onDismiss();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [message, onDismiss]);

  return (
    <div role="status" aria-live="polite" className={styles.undoRegion}>
      {message ? (
        <div className={styles.undo}>
          <span>{message}</span>
          <Button variant="secondary" ref={undoRef} onClick={onUndo}>
            Deshacer
          </Button>
          <button
            type="button"
            className={styles.undoClose}
            aria-label="Cerrar aviso"
            onClick={onDismiss}
          >
            <Icon name="close" size={16} />
          </button>
        </div>
      ) : null}
    </div>
  );
}
