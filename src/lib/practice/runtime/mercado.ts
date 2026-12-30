import type { ModeRuntimePayload } from "../mode-runtime";
import { MERCADO_V1 } from "../prompts/mercado.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: MERCADO_V1,
  rubricHints: {
    estructura: "Aclara qué mide y descompone el mercado en bloques que no se solapan.",
    supuestos: "Los dice en voz alta, son razonables y redondea con criterio.",
    calculo: "Hace las cuentas con orden y cuida las unidades.",
    contraste: "Comprueba el resultado por otra vía o con sentido común.",
  },
};
