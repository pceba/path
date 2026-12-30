"use client";

import { LazyExerciseLoader } from "./LazyExerciseLoader";

const loadExhibitDrill = () => import("./ExhibitDrill").then((m) => m.ExhibitDrill);

/**
 * Lazy loader keeping the 10-exhibit interactive deck out of `/preparacion/ejercicios`
 * First Load JS and deferring chunk download until the section approaches the viewport.
 */
export function LazyExhibitDrill() {
  return (
    <LazyExerciseLoader
      loader={loadExhibitDrill}
      deferUntilVisible
      loadingMessage="Cargando gráficos interactivos..."
      errorMessage="No se han podido cargar los gráficos interactivos. Revisa tu conexión e inténtalo de nuevo."
    />
  );
}
