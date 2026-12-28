"use client";

import { useEffect, useState, type ComponentType } from "react";

const loadExhibitDrill = () => import("./ExhibitDrill").then((m) => m.ExhibitDrill);

/**
 * Lazy loader keeping the 10-exhibit interactive deck out of `/preparacion/ejercicios`
 * First Load JS while still rendering smoothly below the fold.
 */
export function LazyExhibitDrill() {
  const [Component, setComponent] = useState<ComponentType | null>(null);

  useEffect(() => {
    let active = true;
    void loadExhibitDrill().then((Loaded) => {
      if (active) setComponent(() => Loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!Component) {
    return (
      <div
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
