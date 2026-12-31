"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import styles from "./tracker.module.css";

/**
 * Inline recovery shown on `/candidaturas` when the signed-in `applications` query fails.
 * Keeps the user's account data separate from the browser-only `LocalTracker` fallback.
 */
export function TrackerLoadError() {
  const [retrying, setRetrying] = useState(false);

  function retry() {
    setRetrying(true);
    window.location.reload();
  }

  return (
    <Notice tone="alert">
      <span className={styles.alertInner}>
        <span>
          No hemos podido cargar tus candidaturas ahora mismo. Los datos de tu cuenta siguen a
          salvo; inténtalo de nuevo en unos segundos.
        </span>
        <Button variant="secondary" disabled={retrying} onClick={retry}>
          {retrying ? "Reintentando…" : "Reintentar"}
        </Button>
      </span>
    </Notice>
  );
}
