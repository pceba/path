"use client";

import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { useDynamicModule } from "@/components/ui/useDynamicModule";
import { ExerciseLoadingShell } from "./LazyExerciseLoader";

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
      <ExerciseLoadingShell style={{ minBlockSize: "30rem", borderRadius: "var(--radius-xl)" }}>
        Cargando gimnasio de cálculo mental...
      </ExerciseLoadingShell>
    );
  }

  return <Component initialSeed={initialSeed} />;
}
