import type { ModeRuntimePayload } from "../mode-runtime";
import { LEGAL_V1 } from "../prompts/legal.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: LEGAL_V1,
  rubricHints: {
    encuadre: "Identifica los problemas legales clave y su impacto comercial para el cliente.",
    priorizacion: "Distingue los riesgos críticos de los secundarios y cuantifica su relevancia.",
    remedios:
      "Propone mecanismos concretos (condiciones suspensivas, indemnidades, precio o escrow).",
    recomendacion: "Comunica un criterio claro y accionable para la negociación sin rodeos.",
  },
};
