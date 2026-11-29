"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import styles from "./sources.module.css";

/**
 * Sources as a drawer: a side panel from 40 rem up, a bottom sheet on phones. It is a native
 * modal `<dialog>`, so focus is trapped, Escape closes it and focus returns to the opener (the
 * "Ver fuentes" button, or the citation the reader clicked). The list stays in the HTML (so
 * `#fuente-N` exists for crawlers and tests) and, with scripting off, is shown inline instead.
 * Clicking an in-text citation (`#fuente-N`) opens the drawer and scrolls to that entry.
 */
export function SourcesDisclosure({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const reveal = (id: string): boolean => {
      const target = document.getElementById(id);
      if (!target || !el.contains(target)) return false;
      if (!el.open) el.showModal();
      el.querySelectorAll("[data-hit]").forEach((n) => n.removeAttribute("data-hit"));
      target.setAttribute("data-hit", "");
      requestAnimationFrame(() => target.scrollIntoView({ block: "center" }));
      return true;
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="#fuente-"]');
      if (!a || el.contains(a)) return;
      if (reveal(a.getAttribute("href")!.slice(1))) {
        e.preventDefault();
        history.pushState(null, "", a.getAttribute("href"));
      }
    };
    const onHash = () => reveal(location.hash.slice(1));
    document.addEventListener("click", onClick);
    window.addEventListener("hashchange", onHash);
    if (location.hash.startsWith("#fuente-")) onHash();
    return () => {
      document.removeEventListener("click", onClick);
      window.removeEventListener("hashchange", onHash);
    };
  }, []);

  return (
    <section className={styles.sources} aria-label={title}>
      <div className={styles.bar}>
        <h2 className={styles.heading}>
          {title} ({count})
        </h2>
        <button
          type="button"
          className={styles.open}
          aria-haspopup="dialog"
          onClick={() => ref.current?.showModal()}
        >
          Ver {count === 1 ? "la fuente" : `las ${count} fuentes`}
        </button>
      </div>
      <dialog
        ref={ref}
        className={styles.drawer}
        aria-labelledby={titleId}
        // Clicks on the backdrop land on the <dialog> itself; the panel inside fills it.
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close();
        }}
      >
        <div className={styles.panel}>
          <div className={styles.head}>
            <h2 id={titleId} className={styles.drawerTitle}>
              {title} ({count})
            </h2>
            <button
              type="button"
              className={styles.close}
              aria-label="Cerrar"
              onClick={() => ref.current?.close()}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M6 6l12 12M18 6L6 18"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
          <div className={styles.body}>{children}</div>
        </div>
      </dialog>
    </section>
  );
}
