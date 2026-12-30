import type { ModeRuntimePayload } from "../mode-runtime";
import { IADATOS_V1 } from "../prompts/iadatos.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: IADATOS_V1,
  rubricHints: {
    rigor: "Usa bien métricas, validación, experimentos y detecta sesgos o fugas de datos.",
    diseno: "Conecta arquitectura, datos, latencia, coste y casos de fallo en producción.",
    negocio: "Traduce decisiones técnicas y umbrales a impacto económico y de usuario.",
    comunicacion: "Explica con sencillez, reconoce límites y razona en voz alta sin inventar.",
  },
};
