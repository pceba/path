"use client";

import { useEffect, useState, type ComponentType } from "react";
import { ExerciseLoadingShell } from "./LazyExerciseLoader";

type MathDrillProps = { initialSeed?: number };

const loadMathDrill = () => import("./MathDrill").then((m) => m.MathDrill);

/**
 * Lazy loader keeping the mental-math gym and its problem bank out of
 * `/preparacion/ejercicios` First Load JS while reserving its resting height
 * above the fold to avoid layout shift.
 */
export function LazyMathDrill({ initialSeed }: MathDrillProps) {
  const [Component, setComponent] = useState<ComponentType<MathDrillProps> | null>(null);

  useEffect(() => {
    let active = true;
    void loadMathDrill().then((Loaded) => {
      if (active) setComponent(() => Loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  if (!Component) {
    return (
      <ExerciseLoadingShell style={{ minBlockSize: "30rem", borderRadius: "var(--radius-xl)" }}>
        Cargando gimnasio de cálculo mental...
      </ExerciseLoadingShell>
    );
  }

  return <Component initialSeed={initialSeed} />;
}
