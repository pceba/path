"use client";

import type { ComponentType } from "react";
import { Button, Notice, useDynamicModule } from "@/components/ui";

export type SimulatorKind =
  "consultoria" | "banca" | "pe" | "emprendimiento" | "big-law" | "ia" | "data-science";

const LOADERS: Record<SimulatorKind, () => Promise<ComponentType>> = {
  consultoria: () =>
    import("@/components/industries/consulting/CaseSimulator").then((m) => m.CaseSimulator),
  banca: () =>
    import("@/components/industries/banca-de-inversion/ValuationSimulator").then(
      (m) => m.ValuationSimulator,
    ),
  pe: () =>
    import("@/components/industries/private-equity/LboSimulator").then((m) => m.LboSimulator),
  emprendimiento: () =>
    import("@/components/industries/emprendimiento/StartupMetricsSimulator").then(
      (m) => m.StartupMetricsSimulator,
    ),
  "big-law": () =>
    import("@/components/industries/big-law/DueDiligenceSimulator").then(
      (m) => m.DueDiligenceSimulator,
    ),
  ia: () =>
    import("@/components/industries/inteligencia-artificial/RagArchitectureSimulator").then(
      (m) => m.RagArchitectureSimulator,
    ),
  "data-science": () =>
    import("@/components/industries/data-science/AbTestSqlSimulator").then(
      (m) => m.AbTestSqlSimulator,
    ),
};

/**
 * Client-side dynamic loader keeping each bespoke industry simulator out of the
 * shared MDX entry chunk so non-exercise chapters and industry hubs stay fast and lean.
 */
export function SimulatorMount({ kind }: { kind: SimulatorKind }) {
  const { value: Component, status, retry } = useDynamicModule(LOADERS[kind]);

  if (status === "error") {
    return (
      <div style={{ display: "grid", gap: "var(--space-3)", justifyItems: "start" }}>
        <Notice tone="alert">
          No se ha podido cargar el simulador interactivo. Revisa tu conexión e inténtalo de nuevo.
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
        Cargando simulador interactivo...
      </div>
    );
  }

  return <Component />;
}
