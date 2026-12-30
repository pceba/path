import type { ModeRuntimePayload } from "../mode-runtime";
import { STARTUP_V1 } from "../prompts/startup.v1";

export const RUNTIME: ModeRuntimePayload = {
  system: STARTUP_V1,
  rubricHints: {
    foco: "Aísla el cuello de botella principal y define qué hipótesis validar primero.",
    metricas: "Maneja con orden margen bruto, LTV/CAC, payback, retención y runway.",
    distribucion: "Propone canales y palancas realistas para adquirir y retener clientes.",
    priorizacion: "Elige qué hacer en 90 días, qué descartar y qué señal cambia la decisión.",
  },
};
