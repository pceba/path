import type { ModeRuntimePayload } from "../mode-runtime";
import { COMPORTAMIENTO_V1 } from "../prompts/comportamiento.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: COMPORTAMIENTO_V1,
  rubricHints: {
    situacion: "Da contexto justo y deja claro qué se esperaba de él o ella.",
    accion: "Cuenta lo que hizo personalmente, no solo lo que hizo el grupo.",
    resultado: "Cierra con un resultado concreto y comprobable.",
    reflexion: "Extrae un aprendizaje creíble y coherente con su historia.",
  },
};
