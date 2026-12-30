"use client";

import { LazyExerciseLoader } from "./LazyExerciseLoader";

const loadFlashcardDrill = () => import("./FlashcardDrill").then((m) => m.FlashcardDrill);

/**
 * Lazy loader keeping the 42-card spaced-repetition deck out of `/preparacion/ejercicios`
 * First Load JS and deferring chunk download until the section approaches the viewport.
 */
export function LazyFlashcardDrill() {
  return (
    <LazyExerciseLoader
      loader={loadFlashcardDrill}
      deferUntilVisible
      loadingMessage="Cargando tarjetas de repaso activo..."
      errorMessage="No se han podido cargar las tarjetas de repaso activo. Revisa tu conexión e inténtalo de nuevo."
    />
  );
}
