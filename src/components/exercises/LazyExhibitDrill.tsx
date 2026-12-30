"use client";

import { Button, Notice, useDynamicModule } from "@/components/ui";

const loadExhibitDrill = () => import("./ExhibitDrill").then((m) => m.ExhibitDrill);

/**
 * Lazy loader keeping the 10-exhibit interactive deck out of `/preparacion/ejercicios`
 * First Load JS while still rendering smoothly below the fold.
 */
export function LazyExhibitDrill() {
  const { value: Component, status, retry } = useDynamicModule(loadExhibitDrill);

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
