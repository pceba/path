import type { ModeRuntimePayload } from "../mode-runtime";
import { RENTABILIDAD_V1 } from "../prompts/rentabilidad.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: RENTABILIDAD_V1,
  rubricHints: {
    diagnostico: "Separa ingresos y costes y baja hasta precio, volumen y mezcla.",
    hipotesis: "Prioriza y dice qué dato la confirmaría o la descartaría.",
    calculo: "Cuantifica el efecto con las cifras que le dan.",
    recomendacion: "Responde primero, justifica después y nombra riesgos.",
  },
};
