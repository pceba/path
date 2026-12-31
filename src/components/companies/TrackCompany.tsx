"use client";

import { useState } from "react";
import { TrackedStatus } from "@/components/tracker/TrackedStatus";
import { useTrackedRefs } from "@/components/tracker/useTrackedRefs";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { hasSessionCookie } from "@/components/ui/session-state";
import { firmToApplication, type TrackedFirm } from "@/lib/companies/tracker";
import { addPostingApplication } from "@/lib/tracker/actions";
import { loadLocal, saveLocal } from "@/lib/tracker/store";
import { companyToTrackedRef } from "@/lib/tracker/tracked-refs";

/**
 * "Añadir a candidaturas" on a profile. Signed in it goes to the account (same action as a
 * posting, which ignores a repeated link); signed out, or if the session ended, to this browser.
 */
export function TrackCompany({ firm }: { firm: TrackedFirm }) {
  const [busy, setBusy] = useState(false);
  const tracked = useTrackedRefs();
  const trackedStage = tracked.getCompanyStage(firm);

  function addHere() {
    const items = loadLocal();
    const careers = firm.careers?.trim() || null;
    if (
      items.some((a) => (a.firm === firm.name && a.role === null) || (careers && a.url === careers))
    ) {
      toast(`${firm.name} ya estaba en tus candidaturas.`);
      return;
    }
    const ok = saveLocal([firmToApplication(firm), ...items]);
    toast(
      ok
        ? `${firm.name} añadida a tus candidaturas.`
        : "No la hemos añadido: tu navegador no deja guardar datos. Prueba en una ventana normal, no privada.",
    );
  }

  async function add() {
    if (!hasSessionCookie(document.cookie) || !tracked.isAccount) return addHere();
    setBusy(true);
    try {
      const result = await addPostingApplication(firmToApplication(firm));
      if (result.signedOut) {
        tracked.markLapsed();
        addHere();
      } else if (result.error) {
        toast(result.error);
      } else {
        tracked.markTracked(companyToTrackedRef(firm));
        toast(
          result.duplicate
            ? `${firm.name} ya estaba en tus candidaturas.`
            : `${firm.name} añadida a tus candidaturas.`,
        );
      }
    } catch {
      toast("No hemos podido guardarla en tu cuenta. Inténtalo de nuevo.");
    } finally {
      setBusy(false);
    }
  }

  if (trackedStage) {
    return <TrackedStatus stage={trackedStage} contextLabel={firm.name} />;
  }

  return (
    <Button onClick={add} disabled={busy}>
      Añadir a candidaturas
    </Button>
  );
}
