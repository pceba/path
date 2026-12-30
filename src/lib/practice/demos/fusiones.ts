import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Caso ficticio: una distribuidora de alimentación regional quiere comprar una cadena de tiendas online más pequeña, también inventada. Te piden opinión. ¿Por qué podría tener sentido comprar y no crecer por su cuenta?",
  },
  {
    role: "user",
    content:
      "Compraría para ganar clientes y capacidad de venta online ya hechos, y podría compartir logística. Pero comprobaría que la tienda online no dependa de pocos clientes.",
  },
  {
    role: "assistant",
    content:
      "Has separado sinergias y riesgo, buen reflejo. Ahora una valoración sencilla: si te digo que la tienda tiene un resultado operativo ficticio de 5 millones, ¿qué método usarías y qué rango te parecería razonable?",
  },
];
