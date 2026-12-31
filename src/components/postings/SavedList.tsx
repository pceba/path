"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type RefObject } from "react";
import { TrackedStatus } from "@/components/tracker/TrackedStatus";
import { useTrackedRefs } from "@/components/tracker/useTrackedRefs";
import { Button } from "@/components/ui/Button";
import { toast } from "@/components/ui/Toast";
import { focusHeadingFallback, useListRemovalFocus } from "@/lib/a11y/focus";
import { unsavePosting } from "@/lib/saved/actions";
import { savedToApplicationDraft } from "@/lib/saved/derive";
import type { SavedItem } from "@/lib/saved/types";
import { addPostingApplication } from "@/lib/tracker/actions";
import { savedItemToTrackedRef, type TrackedRef } from "@/lib/tracker/tracked-refs";
import { formatDay } from "./format";
import styles from "./postings.module.css";

/**
 * The saved postings of the signed-in visitor, as «Mi cuenta» shows them. The link goes to the
 * original posting (that is where one applies); removing and moving to the tracker are actions.
 */
export function SavedList({
  items,
  trackedRefs = [],
  fallbackRef,
}: {
  items: SavedItem[];
  trackedRefs?: TrackedRef[];
  fallbackRef?: RefObject<HTMLElement | null>;
}) {
  const router = useRouter();
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const linkRefs = useRef<Map<string, HTMLAnchorElement>>(new Map());
  const tracked = useTrackedRefs({ signedIn: true, initialRefs: trackedRefs });
  const shown = items.filter((i) => !gone.has(i.ref));
  const shownIds = shown.map((i) => i.ref);

  const { recordRemoval } = useListRemovalFocus(
    shownIds,
    (id) => linkRefs.current.get(id),
    fallbackRef,
    { getFallback: focusHeadingFallback },
  );

  async function remove(item: SavedItem) {
    setBusy(item.ref);
    try {
      const r = await unsavePosting(item.ref);
      if (r.error) return toast(r.error);
      recordRemoval(item.ref);
      setGone((cur) => new Set(cur).add(item.ref));
      toast("Quitada de tus guardadas.");
      router.refresh();
    } catch {
      toast("No hemos podido quitarla. Inténtalo de nuevo.");
    } finally {
      setBusy(null);
    }
  }

  async function addToTracker(item: SavedItem) {
    setBusy(item.ref);
    try {
      const r = await addPostingApplication(savedToApplicationDraft(item));
      if (r.error) return toast(r.error);
      tracked.markTracked(savedItemToTrackedRef(item));
      toast(
        r.duplicate
          ? "Ya está en tus candidaturas."
          : `${item.data.company || item.data.title} añadida a tus candidaturas.`,
      );
    } catch {
      toast("No hemos podido añadirla. Inténtalo de nuevo.");
    } finally {
      setBusy(null);
    }
  }

  if (shown.length === 0) return null;

  return (
    <ul className={styles.savedList} aria-label="Ofertas guardadas" data-testid="saved-list">
      {shown.map((item) => {
        const saved = formatDay(item.created_at);
        const trackedStage = tracked.getPostingStage(item.ref);
        return (
          <li key={item.ref} className={styles.savedItem} data-testid="saved-item">
            <div className={styles.savedMain}>
              <p className={styles.savedTitle}>
                <a
                  ref={(el) => {
                    if (el) linkRefs.current.set(item.ref, el);
                    else linkRefs.current.delete(item.ref);
                  }}
                  href={item.ref}
                  target="_blank"
                  rel="noopener noreferrer nofollow"
                >
                  {item.data.title}
                  <span className="sr-only"> (se abre en otra pestaña)</span>
                </a>
              </p>
              {item.data.company ? (
                <p className={styles.savedCompany}>{item.data.company}</p>
              ) : null}
              {saved ? <p className={styles.savedDate}>Guardada el {saved}</p> : null}
            </div>
            <div className={styles.savedActions}>
              {trackedStage ? (
                <TrackedStatus stage={trackedStage} contextLabel={item.data.title} />
              ) : (
                <Button
                  variant="secondary"
                  disabled={busy === item.ref}
                  onClick={() => addToTracker(item)}
                >
                  Añadir a candidaturas
                  <span className="sr-only"> ({item.data.title})</span>
                </Button>
              )}
              <Button variant="ghost" disabled={busy === item.ref} onClick={() => remove(item)}>
                Quitar
                <span className="sr-only"> {item.data.title} de guardadas</span>
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
