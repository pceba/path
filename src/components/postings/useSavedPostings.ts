"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "@/components/ui/Toast";
import { savePosting, unsavePosting } from "@/lib/saved/actions";
import { withoutSaved, withSaved } from "@/lib/saved/store";
import { draftFromPosting } from "@/lib/saved/validate";
import { useLocalSaved } from "./useLocalSaved";

type Savable = { source_url: string; title: string; company: string };

const GENERIC = "No hemos podido guardar los cambios. Inténtalo de nuevo.";
const NO_STORAGE =
  "No la hemos guardado: tu navegador no deja guardar datos. Prueba en una ventana normal, no privada.";

/**
 * «Guardar oferta». Signed in, saves live in `saved_items` (the page passes the links already
 * saved); signed out, in this browser with the same shape. If the session lapses while the page
 * is open, the click falls back to the browser instead of being lost.
 */
export function useSavedPostings({
  signedIn,
  initialRefs,
}: {
  signedIn: boolean;
  initialRefs: string[];
}) {
  const local = useLocalSaved();
  const [remote, setRemote] = useState(() => new Set(initialRefs));
  const [lapsed, setLapsed] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const account = signedIn && !lapsed;

  const localRefs = useMemo(() => new Set((local.items ?? []).map((i) => i.ref)), [local.items]);
  const refs = account ? remote : localRefs;

  const saveToBrowser = useCallback(
    (p: Savable, saving: boolean) => {
      const items = local.items ?? [];
      if (saving) {
        const checked = draftFromPosting(p);
        if (!checked.ok) return toast("Esta oferta no se puede guardar.");
        const next = withSaved(items, {
          kind: "posting",
          ...checked.value,
          created_at: new Date().toISOString(),
        });
        if (next === items) return toast("Ya la tenías guardada.");
        if (!local.save(next)) return toast(NO_STORAGE);
        toast("Oferta guardada en este navegador. Con una cuenta la verás desde cualquier sitio.");
      } else {
        local.save(withoutSaved(items, p.source_url));
        toast("Quitada de tus guardadas.");
      }
    },
    [local],
  );

  const toggle = useCallback(
    async (p: Savable) => {
      if (busy) return;
      const saving = !refs.has(p.source_url);
      if (!account) return saveToBrowser(p, saving);

      const checked = draftFromPosting(p);
      if (saving && !checked.ok) return toast("Esta oferta no se puede guardar.");
      setBusy(p.source_url);
      try {
        const result = saving
          ? await savePosting(checked.ok ? checked.value : null)
          : await unsavePosting(p.source_url);
        if (result.signedOut) {
          setLapsed(true);
          return saveToBrowser(p, saving);
        }
        if (result.error) return toast(result.error);
        setRemote((cur) => {
          const next = new Set(cur);
          if (saving) next.add(p.source_url);
          else next.delete(p.source_url);
          return next;
        });
        toast(saving ? "Oferta guardada en tu cuenta." : "Quitada de tus guardadas.");
      } catch {
        toast(GENERIC);
      } finally {
        setBusy(null);
      }
    },
    [account, busy, refs, saveToBrowser],
  );

  return {
    /** Links saved in the place the visitor is using (account or browser). */
    refs,
    /** False until the browser has been read: a signed-out «Guardadas» view must wait for it. */
    ready: account || local.items !== null,
    busy,
    toggle,
    /** Called by the import banner with the links now in the account. */
    setAccountRefs: (next: string[]) => setRemote(new Set(next)),
  };
}
