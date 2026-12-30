"use client";

import type { ComponentType } from "react";
import { LazyExerciseLoader } from "./LazyExerciseLoader";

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
  return (
    <LazyExerciseLoader
      loader={LOADERS[kind]}
      loadingMessage="Cargando simulador interactivo..."
      errorMessage="No se ha podido cargar el simulador interactivo. Revisa tu conexión e inténtalo de nuevo."
    />
  );
}
