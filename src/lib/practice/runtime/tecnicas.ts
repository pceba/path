import type { ModeRuntimePayload } from "../mode-runtime";
import { TECNICAS_V1 } from "../prompts/tecnicas.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: TECNICAS_V1,
  rubricHints: {
    precision: "Los conceptos y las relaciones entre estados son correctos.",
    razonamiento: "Explica el porqué y llega a la respuesta paso a paso.",
    claridad: "Define los términos y responde sin rodeos.",
    honestidad: "Dice lo que no sabe y razona desde ahí en vez de inventar.",
  },
};
