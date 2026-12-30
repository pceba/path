import type { ModeRuntimePayload } from "../mode-runtime";
import { FUSIONES_V1 } from "../prompts/fusiones.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: FUSIONES_V1,
  rubricHints: {
    logica: "Explica por qué comprar y qué sinergias de ingresos y costes cabría esperar.",
    valoracion: "Justifica un rango razonable con un método sencillo.",
    riesgos: "Nombra lo que puede salir mal y cómo lo reduciría.",
    recomendacion: "Decide comprar o no, a qué precio máximo y con qué condiciones.",
  },
};
