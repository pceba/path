"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, toast } from "@/components/ui";
import { unsavePosting } from "@/lib/saved/actions";
import { savedToApplicationDraft } from "@/lib/saved/derive";
import type { SavedItem } from "@/lib/saved/types";
import { addPostingApplication } from "@/lib/tracker/actions";
import { formatDay } from "./format";
import styles from "./postings.module.css";

/**
 * The saved postings of the signed-in visitor, as «Mi cuenta» shows them. The link goes to the
 * original posting (that is where one applies); removing and moving to the tracker are actions.
 */
export function SavedList({ items }: { items: SavedItem[] }) {
  const router = useRouter();
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [busy, setBusy] = useState<string | null>(null);
  const shown = items.filter((i) => !gone.has(i.ref));

  async function remove(item: SavedItem) {
    setBusy(item.ref);
    try {
      const r = await unsavePosting(item.ref);
      if (r.error) return toast(r.error);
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
        return (
          <li key={item.ref} className={styles.savedItem} data-testid="saved-item">
            <div className={styles.savedMain}>
              <p className={styles.savedTitle}>
                <a href={item.ref} target="_blank" rel="noopener noreferrer nofollow">
                  {item.data.title}
                  <span className={styles.sr}> (se abre en otra pestaña)</span>
                </a>
              </p>
              {item.data.company ? (
                <p className={styles.savedCompany}>{item.data.company}</p>
              ) : null}
              {saved ? <p className={styles.savedDate}>Guardada el {saved}</p> : null}
            </div>
            <div className={styles.savedActions}>
              <Button
                variant="secondary"
                disabled={busy === item.ref}
                onClick={() => addToTracker(item)}
              >
                Añadir a candidaturas
                <span className={styles.sr}> ({item.data.title})</span>
              </Button>
              <Button variant="ghost" disabled={busy === item.ref} onClick={() => remove(item)}>
                Quitar
                <span className={styles.sr}> {item.data.title} de guardadas</span>
              </Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
