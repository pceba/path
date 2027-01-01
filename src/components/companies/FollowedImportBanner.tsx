"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/Button";
import { announce } from "@/components/ui/LiveRegion";
import { focusHeadingFallback, useReturnFocus } from "@/lib/a11y/focus";
import { importFollowedCompanies } from "@/lib/saved/companies-actions";
import { useLocalFollowed } from "./useLocalFollowed";
import styles from "./followed-list.module.css";

/**
 * Signed in, with followed employers still in this browser (`path.followed.v1`): offers to copy
 * them into `saved_items` (`kind = 'company'`), clearing local storage only after success.
 */
export function FollowedImportBanner({
  onImported,
  fallbackRef,
}: {
  /** Receives the slugs now in the account. Without it, the page is refreshed. */
  onImported?: (slugs: string[]) => void;
  /** Element to focus after the banner dismisses on import or discard. */
  fallbackRef?: RefObject<HTMLElement | null>;
}) {
  const local = useLocalFollowed();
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
    const count = pending;
    try {
      const r = await importFollowedCompanies(local.items ?? []);
      if (r.error || !r.slugs) {
        const msg = r.error ?? "No hemos podido importarlas.";
        setError(msg);
        announce(msg, "assertive");
        return;
      }
      dismissedByUserRef.current = true;
      local.clear();
      announce(
        count === 1
          ? "1 empresa seguida importada a tu cuenta."
          : `${count} empresas seguidas importadas a tu cuenta.`,
        "polite",
      );
      if (onImported) onImported(r.slugs);
      else router.refresh();
    } catch {
      const msg = "No hemos podido importarlas.";
      setError(msg);
      announce(msg, "assertive");
    } finally {
      setWorking(false);
    }
  }

  function discard() {
    dismissedByUserRef.current = true;
    local.clear();
  }

  return (
    <div className={styles.banner} role="region" aria-label="Importar empresas seguidas">
      <p>
        Tienes {pending} {pending === 1 ? "empresa seguida" : "empresas seguidas"} en este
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
