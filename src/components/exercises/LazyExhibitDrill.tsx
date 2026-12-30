"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Notice, useDynamicModule } from "@/components/ui";

const loadExhibitDrill = () => import("./ExhibitDrill").then((m) => m.ExhibitDrill);

/**
 * Lazy loader keeping the 10-exhibit interactive deck out of `/preparacion/ejercicios`
 * First Load JS and deferring chunk download until the section approaches the viewport.
 */
export function LazyExhibitDrill() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);

  useEffect(() => {
    if (shouldLoad) return;
    let active = true;
    const el = containerRef.current;
    if (!el || !("IntersectionObserver" in window)) {
      Promise.resolve().then(() => {
        if (active) setShouldLoad(true);
      });
      return () => {
        active = false;
      };
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();
        setShouldLoad(true);
      },
      { rootMargin: "200px 0px" },
    );
    observer.observe(el);

    return () => {
      active = false;
      observer.disconnect();
    };
  }, [shouldLoad]);

  const {
    value: Component,
    status,
    retry,
  } = useDynamicModule(loadExhibitDrill, {
    enabled: shouldLoad,
  });

  if (status === "error") {
    return (
      <div style={{ display: "grid", gap: "var(--space-3)", justifyItems: "start" }}>
        <Notice tone="alert">
          No se han podido cargar los gráficos interactivos. Revisa tu conexión e inténtalo de
          nuevo.
        </Notice>
        <Button variant="secondary" onClick={retry}>
          Reintentar
        </Button>
      </div>
    );
  }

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
