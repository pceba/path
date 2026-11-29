"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Sheet } from "./Sheet";
import styles from "./sources.module.css";

/**
 * Sources as a drawer, on the shared `Sheet`: a side panel from 600 px up, a bottom sheet on
 * phones (one implementation, so focus trap, Escape, scroll lock, motion and safe areas are the
 * same everywhere). The list stays in the HTML (so `#fuente-N` exists for crawlers and tests)
 * and, with scripting off, is shown inline instead. Clicking an in-text citation (`#fuente-N`)
 * opens the drawer and scrolls to that entry.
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
  const [open, setOpen] = useState(false);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const reveal = (id: string): boolean => {
      const body = bodyRef.current;
      const target = document.getElementById(id);
      if (!body || !target || !body.contains(target)) return false;
      setOpen(true);
      body.querySelectorAll("[data-hit]").forEach((n) => n.removeAttribute("data-hit"));
      target.setAttribute("data-hit", "");
      // Two frames: the first one lets Sheet call showModal(), the second sees the real layout.
      requestAnimationFrame(() =>
        requestAnimationFrame(() => target.scrollIntoView({ block: "center" })),
      );
      return true;
    };
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href^="#fuente-"]');
      if (!a || bodyRef.current?.contains(a)) return;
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
          onClick={() => setOpen(true)}
        >
          Ver {count === 1 ? "la fuente" : `las ${count} fuentes`}
        </button>
      </div>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={`${title} (${count})`}
        placement="side"
        inlineWithoutScript
      >
        <div ref={bodyRef} className={styles.body}>
          {children}
        </div>
      </Sheet>
    </section>
  );
}
