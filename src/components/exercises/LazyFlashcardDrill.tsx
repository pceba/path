"use client";

import { useEffect, useState, type ComponentType } from "react";

const loadFlashcardDrill = () => import("./FlashcardDrill").then((m) => m.FlashcardDrill);

/**
 * Lazy loader keeping the 42-card spaced-repetition deck out of `/preparacion/ejercicios`
 * First Load JS while still rendering smoothly right below the fold.
 */
export function LazyFlashcardDrill() {
  const [Component, setComponent] = useState<ComponentType | null>(null);

  useEffect(() => {
    let active = true;
    void loadFlashcardDrill().then((Loaded) => {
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
        Cargando tarjetas de repaso activo...
      </div>
    );
  }

  return <Component />;
}
