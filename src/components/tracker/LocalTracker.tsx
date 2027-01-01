"use client";

import { useMemo } from "react";
import { toggleChecklistItem } from "@/lib/tracker/derive";
import { newId } from "@/lib/tracker/store";
import type { CompanyRef } from "@/lib/companies/match";
import { MAX_IMPORT, type Application } from "@/lib/tracker/types";
import { isValidDate, validateDraft } from "@/lib/tracker/validate";
import { TrackerView, type TrackerActions } from "./TrackerView";
import { useLocalApplications } from "./useLocalApplications";

/** Tracker for visitors without an account: everything stays in this browser. */
export function LocalTracker({
  companies,
  initialEditId,
}: {
  companies: readonly CompanyRef[];
  initialEditId?: string;
}) {
  const { items, save, persisted } = useLocalApplications();

  const actions = useMemo<TrackerActions>(() => {
    const current = () => items ?? [];
    const touch = (a: Application): Application => ({ ...a, updated_at: new Date().toISOString() });
    return {
      async add(draft) {
        const now = new Date().toISOString();
        save([...current(), { ...draft, id: newId(), created_at: now, updated_at: now }]);
        return null;
      },
      async importBatch(drafts) {
        const valid = drafts
          .slice(0, MAX_IMPORT)
          .map((d) => validateDraft(d))
          .flatMap((r) => (r.ok ? [r.value] : []));
        if (valid.length === 0) return { error: null, count: 0 };
        const now = new Date().toISOString();
        const added: Application[] = valid.map((draft) => ({
          ...draft,
          id: newId(),
          created_at: now,
          updated_at: now,
        }));
        save([...current(), ...added]);
        return { error: null, count: added.length };
      },
      async update(id, draft) {
        save(current().map((a) => (a.id === id ? touch({ ...a, ...draft }) : a)));
        return null;
      },
      async move(id, stage, appliedOn) {
        const fillDate =
          stage === "enviada" && appliedOn && isValidDate(appliedOn) ? appliedOn : null;
        save(
          current().map((a) =>
            a.id === id
              ? touch({
                  ...a,
                  stage,
                  ...(fillDate && a.applied_on === null ? { applied_on: fillDate } : {}),
                })
              : a,
          ),
        );
        return null;
      },
      async toggleStep(id, itemId) {
        save(
          current().map((a) => {
            if (a.id !== id) return a;
            const updated = toggleChecklistItem(a.checklist ?? [], itemId);
            if (!updated.toggled) return a;
            return touch({
              ...a,
              checklist: updated.checklist,
              next_step: updated.next_step,
              next_step_on: updated.next_step_on,
            });
          }),
        );
        return null;
      },
      async remove(id) {
        save(current().filter((a) => a.id !== id));
        return null;
      },
    };
  }, [items, save]);

  return (
    <TrackerView
      items={items}
      companies={companies}
      actions={actions}
      persisted={persisted}
      initialEditId={initialEditId}
      storageNote="Sin cuenta, se guarda solo en este navegador."
    />
  );
}
