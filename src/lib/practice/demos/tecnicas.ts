import type { ChatMessage } from "../../byok/types";

export const DEMO_MESSAGES: ChatMessage[] = [
  {
    role: "assistant",
    content:
      "Empezamos por contabilidad. Una empresa compra una máquina por 100 al contado y la amortiza en 5 años. ¿Cómo afecta al balance y a la cuenta de resultados en el primer año?",
  },
  {
    role: "user",
    content:
      "En el balance, la caja baja 100 y el inmovilizado sube 100. Al amortizar 20, el inmovilizado baja a 80 y el resultado baja 20 antes de impuestos.",
  },
  {
    role: "assistant",
    content:
      "Correcto. Ahora una vuelta más: ¿cómo aparece ese gasto de 20 en el flujo de caja y por qué no sale caja en ese ajuste?",
  },
];
