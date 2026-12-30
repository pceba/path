"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";

const loadExhibitDrill = () => import("./ExhibitDrill").then((m) => m.ExhibitDrill);

/**
 * Lazy loader keeping the 10-exhibit interactive deck out of `/preparacion/ejercicios`
 * First Load JS and deferring chunk download until the section approaches the viewport.
 */
export function LazyExhibitDrill() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [Component, setComponent] = useState<ComponentType | null>(null);

  useEffect(() => {
    let active = true;
    const load = () => {
      void loadExhibitDrill().then((Loaded) => {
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
        Cargando gráficos interactivos...
      </div>
    );
  }

  return <Component />;
}
