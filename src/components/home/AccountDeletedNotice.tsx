"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Icon } from "@/components/icons";
import { Notice } from "@/components/ui/Notice";
import styles from "@/app/(public)/home.module.css";

/** Returns the cleaned relative URL with `cuenta` removed, or `null` if unchanged. */
export function stripAccountParam(href: string): string | null {
  const url = new URL(href);
  if (!url.searchParams.has("cuenta")) return null;
  url.searchParams.delete("cuenta");
  return `${url.pathname}${url.search}${url.hash}`;
}

/**
 * Displays a dismissible confirmation notice when redirected from `deleteAccount()` to
 * `/?cuenta=eliminada`, and removes the query parameter with `history.replaceState` while
 * keeping `/` statically rendered via a `<Suspense>` boundary.
 */
export function AccountDeletedNotice() {
  const searchParams = useSearchParams();
  const isDeletedParam = searchParams.get("cuenta") === "eliminada";
  const [wasTriggered, setWasTriggered] = useState(isDeletedParam);
  const [dismissed, setDismissed] = useState(false);

  if (isDeletedParam && !wasTriggered) {
    setWasTriggered(true);
  }

  useEffect(() => {
    if (!isDeletedParam) return;
    const next = stripAccountParam(window.location.href);
    if (next !== null) {
      window.history.replaceState(window.history.state, "", next);
    }
  }, [isDeletedParam]);

  if (!wasTriggered || dismissed) return null;

  return (
    <div className={`${styles.wrap} ${styles.deletedNoticeWrap}`}>
      <Notice>
        <span className={styles.deletedNoticeRow}>
          <span>Tu cuenta y tus datos se han eliminado definitivamente.</span>
          <button
            type="button"
            className={styles.deletedNoticeClose}
            onClick={() => setDismissed(true)}
            aria-label="Cerrar el aviso"
          >
            <Icon name="close" size={16} />
          </button>
        </span>
      </Notice>
    </div>
  );
}
