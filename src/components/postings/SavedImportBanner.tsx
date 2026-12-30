"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui";
import { focusHeadingFallback, useReturnFocus } from "@/lib/a11y/focus";
import { importSaved } from "@/lib/saved/actions";
import { useLocalSaved } from "./useLocalSaved";
import styles from "./postings.module.css";

/**
 * Signed in, with saves still in this browser: offers to copy them to the account, once. Links
 * already in the account are skipped on the server, and the browser copy is cleared only after
 * the account holds them, so a failed import loses nothing.
 */
export function SavedImportBanner({
  onImported,
  fallbackRef,
}: {
  /** Receives the links now in the account. Without it, the page is refreshed. */
  onImported?: (refs: string[]) => void;
  /** Element to focus after the banner dismisses on import or discard. */
  fallbackRef?: RefObject<HTMLElement | null>;
}) {
  const local = useLocalSaved();
  const router = useRouter();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const emptyRef = useRef<HTMLElement>(null);
  const dismissedByUserRef = useRef(false);
  const pending = local.items?.length ?? 0;

  useReturnFocus(pending > 0, fallbackRef ?? emptyRef, undefined, {
    preventScroll: true,
    shouldReturnFocus: () => {
      if (!dismissedByUserRef.current) return false;
      dismissedByUserRef.current = false;
      return true;
    },
    getFallback: focusHeadingFallback,
  });

  if (pending === 0) return null;

  async function run() {
    setWorking(true);
    setError(null);
    try {
      const r = await importSaved(local.items ?? []);
      if (r.error || !r.refs) {
        setError(r.error ?? "No hemos podido importarlas.");
        return;
      }
      dismissedByUserRef.current = true;
      local.clear();
      if (onImported) onImported(r.refs);
      else router.refresh();
    } catch {
      setError("No hemos podido importarlas.");
    } finally {
      setWorking(false);
    }
  }

  function discard() {
    dismissedByUserRef.current = true;
    local.clear();
  }

  return (
    <div className={styles.banner} role="region" aria-label="Importar ofertas guardadas">
      <p>
        Tienes {pending} {pending === 1 ? "oferta guardada" : "ofertas guardadas"} en este
        navegador.
        {error ? ` ${error}` : ""}
      </p>
      <div className={styles.bannerActions}>
        <Button variant="secondary" onClick={run} disabled={working}>
          {working ? "Importando…" : "Pasarlas a mi cuenta"}
        </Button>
        <Button variant="ghost" onClick={discard} disabled={working}>
          Descartarlas
        </Button>
      </div>
    </div>
  );
}
