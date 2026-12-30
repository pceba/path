import type { ModeRuntimePayload } from "../mode-runtime";
import { CONSULTORIA_V1 } from "../prompts/consultoria.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: CONSULTORIA_V1,
  rubricHints: {
    estructura: "Aclara el objetivo y ordena el problema en bloques claros.",
    calculo: "Hace las cuentas con orden, comprueba órdenes de magnitud.",
    sintesis: "Recomienda primero y justifica después, con riesgos.",
    comunicacion: "Piensa en voz alta, es breve y se adapta a las pistas.",
  },
};
