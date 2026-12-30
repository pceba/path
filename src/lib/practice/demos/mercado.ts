import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Caso ficticio: ¿cuántas bicicletas eléctricas se venden al año en una ciudad española de un millón de habitantes? Antes de calcular: ¿qué quieres medir exactamente y cómo lo descompondrías?",
  },
  {
    role: "user",
    content:
      "Mediría unidades vendidas en un año, solo a particulares. Partiría de la población, la dividiría por hogares y estimaría qué parte compra una bicicleta eléctrica cada año.",
  },
  {
    role: "assistant",
    content:
      "Buena delimitación. Dime tu primer supuesto: ¿cuántas personas por hogar y qué porcentaje de hogares compraría una al año? Di el número en voz alta y por qué lo eliges.",
  },
];
