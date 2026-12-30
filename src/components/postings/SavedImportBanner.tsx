"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { announce, Button } from "@/components/ui";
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
}: {
  /** Receives the links now in the account. Without it, the page is refreshed. */
  onImported?: (refs: string[]) => void;
}) {
  const local = useLocalSaved();
  const router = useRouter();
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = local.items?.length ?? 0;
  if (pending === 0) return null;

  async function run() {
    setWorking(true);
    setError(null);
    const count = pending;
    try {
      const r = await importSaved(local.items ?? []);
      if (r.error || !r.refs) {
        const msg = r.error ?? "No hemos podido importarlas.";
        setError(msg);
        announce(msg, "assertive");
        return;
      }
      local.clear();
      announce(
        count === 1
          ? "1 oferta guardada importada a tu cuenta."
          : `${count} ofertas guardadas importadas a tu cuenta.`,
        "polite",
      );
      if (onImported) onImported(r.refs);
      else router.refresh();
    } catch {
      const msg = "No hemos podido importarlas.";
      setError(msg);
      announce(msg, "assertive");
    } finally {
      setWorking(false);
    }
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
        <Button variant="ghost" onClick={() => local.clear()} disabled={working}>
          Descartarlas
        </Button>
      </div>
    </div>
  );
}
