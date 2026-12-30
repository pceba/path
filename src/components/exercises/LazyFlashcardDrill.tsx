"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";

const loadFlashcardDrill = () => import("./FlashcardDrill").then((m) => m.FlashcardDrill);

/**
 * Lazy loader keeping the 42-card spaced-repetition deck out of `/preparacion/ejercicios`
 * First Load JS and deferring chunk download until the section approaches the viewport.
 */
export function LazyFlashcardDrill() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [Component, setComponent] = useState<ComponentType | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      void loadFlashcardDrill().then((Loaded) => {
        if (active) setComponent(() => Loaded);
      });
    };

    const el = containerRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      load();
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        load();
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(el);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, []);

  if (!Component) {
    return (
      <div
        ref={containerRef}
        role="status"
        style={{
          padding: "var(--space-6)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-lg)",
          background: "var(--color-surface)",
          color: "var(--color-text-muted)",
          font: "400 var(--text-sm) / 1.5 var(--font-sans)",
        }}
      >
        Cargando tarjetas de repaso activo...
      </div>
    );
  }

  return <Component />;
}
