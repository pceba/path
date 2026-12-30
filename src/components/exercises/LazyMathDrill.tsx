"use client";

import { Button, Notice, useDynamicModule } from "@/components/ui";

type MathDrillProps = { initialSeed?: number };

const loadMathDrill = () => import("./MathDrill").then((m) => m.MathDrill);

/**
 * Lazy loader keeping the mental-math gym and its problem bank out of
 * `/preparacion/ejercicios` First Load JS while reserving its resting height
 * above the fold to avoid layout shift.
 */
export function LazyMathDrill({ initialSeed }: MathDrillProps) {
  const { value: Component, status, retry } = useDynamicModule(loadMathDrill);

  if (status === "error") {
    return (
      <div style={{ display: "grid", gap: "var(--space-3)", justifyItems: "start" }}>
        <Notice tone="alert">
          No se ha podido cargar el gimnasio de cálculo mental. Revisa tu conexión e inténtalo de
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
          minBlockSize: "30rem",
          padding: "var(--space-6)",
          border: "1px solid var(--color-border)",
          borderRadius: "var(--radius-xl)",
          background: "var(--color-surface)",
          color: "var(--color-text-muted)",
          font: "400 var(--text-sm) / 1.5 var(--font-sans)",
        }}
      >
        Cargando gimnasio de cálculo mental...
      </div>
    );
  }

  return <Component initialSeed={initialSeed} />;
}
