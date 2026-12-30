import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Caso ficticio: una cadena de gimnasios de barrio ha pasado de ganar 4 millones a ganar 2,5 en tres años. La dirección no sabe por qué. ¿Cómo ordenarías el problema antes de pedir datos?",
  },
  {
    role: "user",
    content:
      "Separaría ingresos y costes. En ingresos miraría socios por precio medio; en costes, fijos como alquiler y personal frente a variables.",
  },
  {
    role: "assistant",
    content:
      "Bien, ya tienes dos ramas. Dato inventado: los ingresos han bajado un 8 % y los costes han subido un 12 %. ¿Dónde mirarías primero y qué hipótesis tienes?",
  },
];
