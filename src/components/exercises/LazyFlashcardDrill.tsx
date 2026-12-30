"use client";

import { Button, Notice, useDynamicModule } from "@/components/ui";

const loadFlashcardDrill = () => import("./FlashcardDrill").then((m) => m.FlashcardDrill);

/**
 * Lazy loader keeping the 42-card spaced-repetition deck out of `/preparacion/ejercicios`
 * First Load JS while still rendering smoothly right below the fold.
 */
export function LazyFlashcardDrill() {
  const { value: Component, status, retry } = useDynamicModule(loadFlashcardDrill);

  if (status === "error") {
    return (
      <div style={{ display: "grid", gap: "var(--space-3)", justifyItems: "start" }}>
        <Notice tone="alert">
          No se han podido cargar las tarjetas de repaso activo. Revisa tu conexión e inténtalo de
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
