"use client";

import { useMemo, useRef, useState, type RefObject } from "react";
import { Button } from "@/components/ui/Button";
import { announce } from "@/components/ui/LiveRegion";
import { useReturnFocus } from "@/lib/a11y/focus";
import {
  addApplication,
  deleteApplication,
  importApplications,
  moveApplication,
  toggleChecklistStep,
  updateApplication,
} from "@/lib/tracker/actions";
import type { CompanyRef } from "@/lib/companies/match";
import type { Application } from "@/lib/tracker/types";
import { TrackerView, type TrackerActions } from "./TrackerView";
import { useLocalApplications } from "./useLocalApplications";
import styles from "./tracker.module.css";

const byCreated = (a: Application, b: Application) => (a.created_at < b.created_at ? -1 : 1);
const SAVE_ERROR = "No hemos podido guardar los cambios. Inténtalo de nuevo.";
const DELETE_ERROR = "No hemos podido eliminar la candidatura. Inténtalo de nuevo.";

/** Tracker for a signed-in user: Supabase is the source of truth, the server re-validates. */
export function RemoteTracker({
  initial,
  companies,
  fallbackRef,
  initialEditId,
}: {
  initial: Application[];
  companies: readonly CompanyRef[];
  fallbackRef?: RefObject<HTMLElement | null>;
  initialEditId?: string;
}) {
  const [items, setItems] = useState(initial);
  const local = useLocalApplications();
  const [importing, setImporting] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const trackerRootRef = useRef<HTMLDivElement>(null);
  const dismissedByUserRef = useRef(false);

  const actions = useMemo<TrackerActions>(
    () => ({
      async add(draft) {
        try {
          const r = await addApplication(draft);
          if (r.item) setItems((cur) => [...cur, r.item!].sort(byCreated));
          return r.error;
        } catch {
          return SAVE_ERROR;
        }
      },
      async importBatch(drafts) {
        try {
          const r = await importApplications(drafts);
          if (r.error || !r.items) {
            return { error: r.error ?? SAVE_ERROR, count: 0 };
          }
          setItems((cur) => [...cur, ...r.items!].sort(byCreated));
          return { error: null, count: r.items.length };
        } catch {
          return { error: SAVE_ERROR, count: 0 };
        }
      },
      async update(id, draft) {
        try {
          const r = await updateApplication(id, draft);
          if (r.item) setItems((cur) => cur.map((a) => (a.id === id ? r.item! : a)));
          return r.error;
        } catch {
          return SAVE_ERROR;
        }
      },
      async move(id, stage, appliedOn) {
        try {
          const r = await moveApplication(id, stage, appliedOn);
          if (r.item) setItems((cur) => cur.map((a) => (a.id === id ? r.item! : a)));
          return r.error;
        } catch {
          return SAVE_ERROR;
        }
      },
      async toggleStep(id, itemId) {
        try {
          const r = await toggleChecklistStep(id, itemId);
          if (r.item) setItems((cur) => cur.map((a) => (a.id === id ? r.item! : a)));
          return r.error;
        } catch {
          return SAVE_ERROR;
        }
      },
      async remove(id) {
        try {
          const r = await deleteApplication(id);
          if (!r.error) setItems((cur) => cur.filter((a) => a.id !== id));
          return r.error;
        } catch {
          return DELETE_ERROR;
        }
      },
    }),
    [],
  );

  const pending = local.items?.length ?? 0;

  useReturnFocus(pending > 0, fallbackRef ?? trackerRootRef, trackerRootRef, {
    preventScroll: true,
    shouldReturnFocus: () => {
      if (!dismissedByUserRef.current) return false;
      dismissedByUserRef.current = false;
      return true;
    },
  });

  async function importLocal() {
    if (importing) return;
    setImporting(true);
    setImportError(null);
    const count = pending;
    try {
      const r = await importApplications(local.items ?? []);
      if (r.error || !r.items) {
        const msg = r.error ?? "No hemos podido importarlas.";
        setImportError(msg);
        announce(msg, "assertive");
        return;
      }
      const importedCount = r.items.length || count;
      setItems((cur) => [...cur, ...r.items!].sort(byCreated));
      dismissedByUserRef.current = true;
      local.clear();
      announce(
        importedCount === 1
          ? "1 candidatura importada a tu cuenta."
          : `${importedCount} candidaturas importadas a tu cuenta.`,
        "polite",
      );
    } catch {
      const msg = "No hemos podido importarlas.";
      setImportError(msg);
      announce(msg, "assertive");
    } finally {
      setImporting(false);
    }
  }

  const banner =
    pending > 0 ? (
      <div className={styles.banner} role="region" aria-label="Importar candidaturas">
        <p>
          Tienes {pending} {pending === 1 ? "candidatura guardada" : "candidaturas guardadas"} en
          este navegador.
          {importError ? ` ${importError}` : ""}
        </p>
        <Button
          variant="secondary"
          onClick={importLocal}
          disabled={importing}
          aria-busy={importing}
        >
          {importing ? "Importando…" : "Importarlas a mi cuenta"}
        </Button>
      </div>
    ) : null;

  return (
    <TrackerView
      items={items}
      companies={companies}
      actions={actions}
      banner={banner}
      containerRef={trackerRootRef}
      initialEditId={initialEditId}
      storageNote="Con tu cuenta, se guardan en ella y las ves desde cualquier dispositivo."
    />
  );
}
